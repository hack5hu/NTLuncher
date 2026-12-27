package com.dummy

import android.content.Context
import android.content.pm.PackageManager
import android.os.Build
import java.io.File
import java.io.PrintWriter
import java.io.StringWriter
import java.text.SimpleDateFormat
import java.util.Date
import java.util.Locale
import java.util.TimeZone

/**
 * Persists uncaught native crashes to app-specific external storage so they can
 * be pulled/downloaded without requiring runtime storage permissions:
 *   Android/data/<packageName>/files/crash_logs/crash_log.txt
 */
object CrashLogger {
    private const val DIR_NAME = "crash_logs"
    private const val ROLLING_LOG_FILE = "crash_log.txt"
    private const val MAX_INDIVIDUAL_FILES = 15
    private const val MAX_ROLLING_BYTES = 512L * 1024L

    @Volatile
    private var installed = false

    fun install(context: Context) {
        if (installed) return
        installed = true
        val appContext = context.applicationContext
        val previousHandler = Thread.getDefaultUncaughtExceptionHandler()
        Thread.setDefaultUncaughtExceptionHandler { thread, throwable ->
            try {
                writeCrash(appContext, "NATIVE_FATAL", thread.name, throwable)
            } catch (_: Throwable) {
                // Never mask the original crash if logging fails
            } finally {
                previousHandler?.uncaughtException(thread, throwable)
            }
        }
    }

    fun getCrashLogDir(context: Context): File {
        val base = context.getExternalFilesDir(DIR_NAME) ?: File(context.filesDir, DIR_NAME)
        if (!base.exists()) {
            base.mkdirs()
        }
        return base
    }

    fun writeCrash(
        context: Context,
        type: String,
        threadName: String,
        throwable: Throwable,
    ) {
        val dir = getCrashLogDir(context)
        val now = Date()
        val fileStamp = SimpleDateFormat("yyyy-MM-dd_HH-mm-ss-SSS", Locale.US).format(now)
        val isoUtc = SimpleDateFormat("yyyy-MM-dd'T'HH:mm:ss.SSS'Z'", Locale.US).apply {
            timeZone = TimeZone.getTimeZone("UTC")
        }.format(now)
        val localStamp = SimpleDateFormat("yyyy-MM-dd HH:mm:ss Z", Locale.US).format(now)

        val stackWriter = StringWriter()
        throwable.printStackTrace(PrintWriter(stackWriter))

        val (versionName, versionCode) = readVersionInfo(context)

        val report = buildString {
            appendLine("============================================================")
            appendLine("Type:        $type")
            appendLine("Time (UTC):  $isoUtc")
            appendLine("Time (Local): $localStamp")
            appendLine("App:         ${context.packageName} v$versionName ($versionCode)")
            appendLine("Device:      ${Build.MANUFACTURER} ${Build.MODEL}")
            appendLine("Android:     ${Build.VERSION.RELEASE} (SDK ${Build.VERSION.SDK_INT})")
            appendLine("ABIs:        ${Build.SUPPORTED_ABIS.joinToString(", ")}")
            appendLine("Thread:      $threadName")
            appendLine("Exception:   ${throwable.javaClass.name}: ${throwable.message ?: ""}")
            appendLine("------------------------------------------------------------")
            append(stackWriter.toString())
            appendLine()
        }

        // Write individual timestamped crash file
        val individual = File(dir, "crash_$fileStamp.txt")
        individual.writeText(report)
        pruneOldFiles(dir)

        // Append to rolling crash_log.txt (trim if over cap)
        val rolling = File(dir, ROLLING_LOG_FILE)
        if (rolling.exists() && rolling.length() + report.length > MAX_ROLLING_BYTES) {
            val existing = rolling.readText()
            val keepFrom = (existing.length - (MAX_ROLLING_BYTES / 2).toInt()).coerceAtLeast(0)
            rolling.writeText(existing.substring(keepFrom))
        }
        rolling.appendText(report)
    }

    private fun pruneOldFiles(dir: File) {
        val files = dir.listFiles { file ->
            file.isFile && file.name.startsWith("crash_") && file.name.endsWith(".txt") && file.name != ROLLING_LOG_FILE
        } ?: return
        if (files.size <= MAX_INDIVIDUAL_FILES) return
        files.sortedBy { it.lastModified() }
            .take(files.size - MAX_INDIVIDUAL_FILES)
            .forEach { it.delete() }
    }

    private fun readVersionInfo(context: Context): Pair<String, Long> {
        return try {
            val pkgInfo = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
                context.packageManager.getPackageInfo(
                    context.packageName,
                    PackageManager.PackageInfoFlags.of(0),
                )
            } else {
                @Suppress("DEPRECATION")
                context.packageManager.getPackageInfo(context.packageName, 0)
            }
            val code = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.P) {
                pkgInfo.longVersionCode
            } else {
                @Suppress("DEPRECATION")
                pkgInfo.versionCode.toLong()
            }
            (pkgInfo.versionName ?: "unknown") to code
        } catch (_: Throwable) {
            "unknown" to -1L
        }
    }
}
