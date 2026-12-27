package com.dummy

import android.app.Activity
import android.app.KeyguardManager
import android.content.Context
import android.content.Intent
import android.os.BatteryManager
import android.os.Build
import android.content.pm.ActivityInfo
import android.content.pm.LauncherApps
import android.content.pm.PackageManager
import android.graphics.Bitmap
import android.graphics.BitmapFactory
import android.graphics.Canvas
import android.graphics.drawable.BitmapDrawable
import android.graphics.drawable.Drawable
import android.os.UserManager
import android.os.UserHandle
import android.util.Base64
import android.app.WallpaperManager
import android.app.usage.UsageEvents
import android.app.usage.UsageStatsManager
import android.app.AppOpsManager
import com.facebook.react.bridge.ActivityEventListener
import com.facebook.react.bridge.Arguments
import com.facebook.react.bridge.Promise
import com.facebook.react.bridge.ReactApplicationContext
import com.facebook.react.bridge.ReactContextBaseJavaModule
import com.facebook.react.bridge.ReactMethod
import com.facebook.react.modules.core.DeviceEventManagerModule
import org.json.JSONArray
import org.json.JSONObject
import android.provider.AlarmClock
import android.provider.CalendarContract
import android.provider.Settings
import android.net.Uri
import java.io.ByteArrayOutputStream
import java.net.HttpURLConnection
import java.net.URL
import java.lang.reflect.Method
import java.util.Calendar

class AppListModule(reactContext: ReactApplicationContext) :
    NativeAppListSpec(reactContext), ActivityEventListener {

    companion object {
        const val NAME = "AppList"
        private const val REQUEST_CODE_CONFIRM_CREDENTIAL = 9912
    }

    override fun getName(): String = NAME

    private var authPromise: Promise? = null
    private var launcherAppsService: LauncherApps? = null
    private var lastBatteryLevel: Int = -1
    private var lastIsCharging: Boolean? = null

    private fun readBatterySnapshot(intent: Intent?): Pair<Int, Boolean>? {
        val batteryIntent = intent ?: try {
            reactApplicationContext.registerReceiver(
                null,
                android.content.IntentFilter(Intent.ACTION_BATTERY_CHANGED),
            )
        } catch (_: Exception) {
            null
        } ?: return null
        val rawLevel = batteryIntent.getIntExtra(BatteryManager.EXTRA_LEVEL, -1)
        val scale = batteryIntent.getIntExtra(BatteryManager.EXTRA_SCALE, -1)
        val level = if (rawLevel >= 0 && scale > 0) (rawLevel * 100) / scale else -1
        val status = batteryIntent.getIntExtra(BatteryManager.EXTRA_STATUS, -1)
        val plugged = batteryIntent.getIntExtra(BatteryManager.EXTRA_PLUGGED, 0)
        val isCharging =
            plugged != 0 || status == BatteryManager.BATTERY_STATUS_CHARGING
        return Pair(level, isCharging)
    }

    private fun emitBatteryState(level: Int, isCharging: Boolean, force: Boolean = false) {
        if (!force && level == lastBatteryLevel && isCharging == lastIsCharging) return
        lastBatteryLevel = level
        lastIsCharging = isCharging
        try {
            if (!reactApplicationContext.hasActiveReactInstance()) return
            val payload = Arguments.createMap().apply {
                putInt("level", level)
                putBoolean("isCharging", isCharging)
            }
            reactApplicationContext
                .getJSModule(DeviceEventManagerModule.RCTDeviceEventEmitter::class.java)
                .emit("onBatteryStateChanged", payload)
        } catch (_: Exception) {}
    }

    private val powerReceiver = object : android.content.BroadcastReceiver() {
        override fun onReceive(context: Context?, intent: Intent?) {
            when (intent?.action) {
                Intent.ACTION_POWER_CONNECTED -> {
                    val snapshot = readBatterySnapshot(null)
                    emitBatteryState(snapshot?.first ?: lastBatteryLevel, true)
                }
                Intent.ACTION_POWER_DISCONNECTED -> {
                    val snapshot = readBatterySnapshot(null)
                    emitBatteryState(snapshot?.first ?: lastBatteryLevel, false)
                }
                Intent.ACTION_BATTERY_CHANGED -> {
                    val snapshot = readBatterySnapshot(intent) ?: return
                    emitBatteryState(snapshot.first, snapshot.second)
                }
            }
        }
    }

    private val profileReceiver = object : android.content.BroadcastReceiver() {
        override fun onReceive(context: Context?, intent: Intent?) {
            val action = intent?.action ?: return
            if (action == Intent.ACTION_PROFILE_AVAILABLE || action == Intent.ACTION_PROFILE_UNAVAILABLE) {
                emitPackageChanged("profile_changed", "")
            }
        }
    }

    init {
        val powerFilter = android.content.IntentFilter().apply {
            addAction(Intent.ACTION_BATTERY_CHANGED)
            addAction(Intent.ACTION_POWER_CONNECTED)
            addAction(Intent.ACTION_POWER_DISCONNECTED)
        }
        val profileFilter = android.content.IntentFilter().apply {
            addAction(Intent.ACTION_PROFILE_AVAILABLE)
            addAction(Intent.ACTION_PROFILE_UNAVAILABLE)
        }
        try {
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
                // System protected broadcasts need RECEIVER_EXPORTED on Android 14+ / HyperOS
                reactContext.registerReceiver(powerReceiver, powerFilter, Context.RECEIVER_EXPORTED)
                reactContext.registerReceiver(profileReceiver, profileFilter, Context.RECEIVER_EXPORTED)
            } else {
                reactContext.registerReceiver(powerReceiver, powerFilter)
                reactContext.registerReceiver(profileReceiver, profileFilter)
            }
        } catch (_: Exception) {}
    }

    private val launcherAppsCallback = object : LauncherApps.Callback() {
        override fun onPackageRemoved(packageName: String, user: UserHandle) {
            emitPackageChanged("removed", packageName)
        }

        override fun onPackageAdded(packageName: String, user: UserHandle) {
            emitPackageChanged("added", packageName)
        }

        override fun onPackageChanged(packageName: String, user: UserHandle) {
            emitPackageChanged("changed", packageName)
        }

        override fun onPackagesAvailable(packageNames: Array<out String>, user: UserHandle, replacing: Boolean) {
            emitPackageChanged("available", packageNames.firstOrNull() ?: "")
        }

        override fun onPackagesUnavailable(packageNames: Array<out String>, user: UserHandle, replacing: Boolean) {
            emitPackageChanged("unavailable", packageNames.firstOrNull() ?: "")
        }
    }

    init {
        reactContext?.addActivityEventListener(this)
        try {
            launcherAppsService = reactContext?.getSystemService(Context.LAUNCHER_APPS_SERVICE) as? LauncherApps
            launcherAppsService?.registerCallback(launcherAppsCallback)
        } catch (_: Exception) {}
        NotificationBadgeService.onPackagesChanged = { pkgs ->
            emitNotificationsChanged(pkgs)
        }
        clearStaleOwnCache()
    }

    private fun clearStaleOwnCache() {
        Thread {
            try {
                val cutoff = System.currentTimeMillis() - 24L * 60L * 60L * 1000L
                listOfNotNull(
                    reactApplicationContext.cacheDir,
                    reactApplicationContext.externalCacheDir
                ).forEach { dir ->
                    deleteStaleFiles(dir, cutoff)
                }
            } catch (_: Exception) {}
        }.start()
    }

    private fun deleteStaleFiles(file: java.io.File, cutoffMs: Long) {
        val children = file.listFiles() ?: return
        for (child in children) {
            if (child.isDirectory) {
                deleteStaleFiles(child, cutoffMs)
                if (child.listFiles()?.isEmpty() == true) {
                    child.delete()
                }
            } else if (child.lastModified() < cutoffMs) {
                child.delete()
            }
        }
    }

    private fun emitNotificationsChanged(packages: Set<String>) {
        try {
            if (!reactApplicationContext.hasActiveReactInstance()) return
            val json = JSONArray(packages.toList()).toString()
            reactApplicationContext
                .getJSModule(DeviceEventManagerModule.RCTDeviceEventEmitter::class.java)
                .emit("onNotificationsChanged", json)
        } catch (_: Exception) {}
    }

    @ReactMethod
    override fun isNotificationAccessGranted(promise: Promise) {
        try {
            val enabled = Settings.Secure.getString(
                reactApplicationContext.contentResolver,
                "enabled_notification_listeners"
            ) ?: ""
            promise.resolve(enabled.contains(reactApplicationContext.packageName))
        } catch (_: Exception) {
            promise.resolve(false)
        }
    }

    @ReactMethod
    override fun openNotificationAccessSettings() {
        try {
            val intent = Intent(Settings.ACTION_NOTIFICATION_LISTENER_SETTINGS).apply {
                addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
            }
            reactApplicationContext.startActivity(intent)
        } catch (e: Exception) {
            e.printStackTrace()
        }
    }

    @ReactMethod
    override fun getActiveNotificationPackages(promise: Promise) {
        try {
            promise.resolve(JSONArray(NotificationBadgeService.getActivePackages().toList()).toString())
        } catch (_: Exception) {
            promise.resolve("[]")
        }
    }

    private fun emitPackageChanged(action: String, packageName: String) {
        try {
            if (!reactApplicationContext.hasActiveReactInstance()) return
            val params = Arguments.createMap().apply {
                putString("action", action)
                putString("packageName", packageName)
            }
            reactApplicationContext
                .getJSModule(DeviceEventManagerModule.RCTDeviceEventEmitter::class.java)
                .emit("onPackageChanged", params)
        } catch (_: Exception) {}
    }

    @ReactMethod
    override fun addListener(_eventName: String) {
        // Required for NativeEventEmitter
    }

    @ReactMethod
    override fun removeListeners(_count: Double) {
        // Required for NativeEventEmitter
    }

    override fun onActivityResult(activity: Activity, requestCode: Int, resultCode: Int, data: Intent?) {
        if (requestCode == REQUEST_CODE_CONFIRM_CREDENTIAL) {
            val promise = authPromise
            authPromise = null
            promise?.resolve(resultCode == Activity.RESULT_OK)
        }
    }

    override fun onNewIntent(intent: Intent) {
        if (intent.action == Intent.ACTION_MAIN && intent.hasCategory(Intent.CATEGORY_HOME)) {
            try {
                if (reactApplicationContext.hasActiveReactInstance()) {
                    reactApplicationContext
                        .getJSModule(DeviceEventManagerModule.RCTDeviceEventEmitter::class.java)
                        .emit("onHomeButtonPressed", null)
                }
            } catch (_: Exception) {}
        }
    }

    override fun invalidate() {
        reactApplicationContext.removeActivityEventListener(this)
        try {
            reactApplicationContext.unregisterReceiver(powerReceiver)
        } catch (_: Exception) {}
        try {
            reactApplicationContext.unregisterReceiver(profileReceiver)
        } catch (_: Exception) {}
        try {
            launcherAppsService?.unregisterCallback(launcherAppsCallback)
        } catch (_: Exception) {}
        NotificationBadgeService.onPackagesChanged = null
        launcherAppsService = null
        authPromise = null
        super.invalidate()
    }

    private fun launchIntentSafely(intent: Intent): Boolean = try {
        intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
        reactApplicationContext.startActivity(intent)
        true
    } catch (_: Exception) {
        false
    }

    private fun launchFirstMatchingPackage(packages: List<String>): Boolean {
        val pm = reactApplicationContext.packageManager
        for (pkg in packages) {
            val launchIntent = pm.getLaunchIntentForPackage(pkg) ?: continue
            if (launchIntentSafely(launchIntent)) return true
        }
        return false
    }

    private fun isPrivateProfile(launcherApps: LauncherApps, profile: UserHandle): Boolean {
        if (Build.VERSION.SDK_INT < Build.VERSION_CODES.VANILLA_ICE_CREAM) return false
        return try {
            launcherApps.getLauncherUserInfo(profile)?.userType == UserManager.USER_TYPE_PROFILE_PRIVATE
        } catch (_: Exception) {
            false
        }
    }

    @ReactMethod
    override fun getPrivateSpaceStatus(promise: Promise) {
        try {
            if (Build.VERSION.SDK_INT < Build.VERSION_CODES.VANILLA_ICE_CREAM) {
                promise.resolve(Arguments.createMap().apply {
                    putBoolean("supported", false)
                    putBoolean("hasPrivateSpace", false)
                    putBoolean("isLocked", false)
                })
                return
            }
            val launcherApps = reactApplicationContext.getSystemService(Context.LAUNCHER_APPS_SERVICE) as LauncherApps
            val userManager = reactApplicationContext.getSystemService(Context.USER_SERVICE) as UserManager
            val privateProfile = userManager.userProfiles.firstOrNull { isPrivateProfile(launcherApps, it) }
            promise.resolve(Arguments.createMap().apply {
                putBoolean("supported", true)
                putBoolean("hasPrivateSpace", privateProfile != null)
                putBoolean("isLocked", privateProfile?.let { userManager.isQuietModeEnabled(it) } ?: false)
            })
        } catch (e: Exception) {
            promise.reject("Error", e)
        }
    }

    @ReactMethod
    override fun togglePrivateSpaceLock(promise: Promise) {
        try {
            if (Build.VERSION.SDK_INT < Build.VERSION_CODES.VANILLA_ICE_CREAM) {
                promise.resolve(false)
                return
            }
            val launcherApps = reactApplicationContext.getSystemService(Context.LAUNCHER_APPS_SERVICE) as LauncherApps
            val userManager = reactApplicationContext.getSystemService(Context.USER_SERVICE) as UserManager
            val privateProfile = userManager.userProfiles.firstOrNull { isPrivateProfile(launcherApps, it) }
            if (privateProfile == null) {
                promise.resolve(false)
                return
            }
            val currentlyLocked = userManager.isQuietModeEnabled(privateProfile)
            val result = userManager.requestQuietModeEnabled(!currentlyLocked, privateProfile)
            promise.resolve(result)
        } catch (e: Exception) {
            promise.reject("Error", e)
        }
    }

    @ReactMethod
    override fun getInstalledApps(promise: Promise) {
        Thread {
            try {
                val launcherApps = reactApplicationContext.getSystemService(Context.LAUNCHER_APPS_SERVICE) as android.content.pm.LauncherApps
                val userManager = reactApplicationContext.getSystemService(Context.USER_SERVICE) as UserManager
                val profiles: List<UserHandle> = userManager.userProfiles

                val appList = JSONArray()
                var indexCounter = 0

                profiles.forEach { profile ->
                    val isPrivate = isPrivateProfile(launcherApps, profile)
                    if (isPrivate && userManager.isQuietModeEnabled(profile)) {
                        return@forEach
                    }
                    val appsForProfile = launcherApps.getActivityList(null, profile)

                    appsForProfile.forEach { appInfo ->
                        val isSystemApp = (appInfo.applicationInfo.flags and
                            (android.content.pm.ApplicationInfo.FLAG_SYSTEM or
                                android.content.pm.ApplicationInfo.FLAG_UPDATED_SYSTEM_APP)) != 0
                        val obj = JSONObject().apply {
                            put("label", appInfo.label.toString())
                            put("packageName", appInfo.applicationInfo.packageName)
                            put("index", indexCounter++)
                            put("isWorkApp", !isPrivate && profile != android.os.Process.myUserHandle())
                            put("isSystemApp", isSystemApp)
                            if (isPrivate) {
                                put("isPrivateApp", true)
                            }
                        }
                        appList.put(obj)
                    }
                }

                promise.resolve(appList.toString())
            } catch (e: Exception) {
                promise.reject("Error", e)
            }
        }.start()
    }

    @ReactMethod
    override fun getAppIcon(packageName: String, promise: Promise) {
        try {
            val pm = reactApplicationContext.packageManager
            val icon = pm.getApplicationIcon(packageName)
            val bitmap = drawableToBitmap(icon)
            val outputStream = ByteArrayOutputStream()
            bitmap.compress(Bitmap.CompressFormat.PNG, 100, outputStream)
            val base64Icon = Base64.encodeToString(outputStream.toByteArray(), Base64.DEFAULT)
            promise.resolve(base64Icon)
        } catch (e: Exception) {
            promise.reject("Error", e)
        }
    }

    private fun drawableToBitmap(drawable: Drawable): Bitmap {
        if (drawable is BitmapDrawable) {
            return drawable.bitmap
        }
        val bitmap = Bitmap.createBitmap(
            drawable.intrinsicWidth.coerceAtLeast(1),
            drawable.intrinsicHeight.coerceAtLeast(1),
            Bitmap.Config.ARGB_8888
        )
        val canvas = Canvas(bitmap)
        drawable.setBounds(0, 0, canvas.width, canvas.height)
        drawable.draw(canvas)
        return bitmap
    }

    @ReactMethod
    override fun launchApp(packageName: String?) {
        if (packageName.isNullOrBlank()) return
        try {
            val pm = reactApplicationContext.packageManager
            var launchIntent = pm.getLaunchIntentForPackage(packageName)

            if (launchIntent == null) {
                val intent = Intent(Intent.ACTION_MAIN, null).apply {
                    addCategory(Intent.CATEGORY_LAUNCHER)
                    setPackage(packageName)
                }
                val activities = pm.queryIntentActivities(intent, 0)
                if (activities.isNotEmpty()) {
                    val activityInfo = activities[0].activityInfo
                    launchIntent = Intent(Intent.ACTION_MAIN).apply {
                        addCategory(Intent.CATEGORY_LAUNCHER)
                        setClassName(activityInfo.packageName, activityInfo.name)
                    }
                }
            }

            if (launchIntent != null) {
                launchIntentSafely(launchIntent)
                return
            }

            val userManager = reactApplicationContext.getSystemService(Context.USER_SERVICE) as? UserManager
            val launcherApps = launcherAppsService ?: (reactApplicationContext.getSystemService(Context.LAUNCHER_APPS_SERVICE) as? LauncherApps)
            if (userManager != null && launcherApps != null) {
                for (profile in userManager.userProfiles) {
                    val activity = launcherApps.getActivityList(packageName, profile).firstOrNull()
                    if (activity != null) {
                        launcherApps.startMainActivity(activity.componentName, profile, null, null)
                        return
                    }
                }
            }
        } catch (e: Exception) {
            e.printStackTrace()
        }
    }

    @ReactMethod
    override fun launchAppForProfile(packageName: String?, isWorkApp: Boolean) {
        if (packageName.isNullOrBlank()) return
        if (isWorkApp) {
            try {
                val userManager = reactApplicationContext.getSystemService(Context.USER_SERVICE) as? UserManager
                val launcherApps = launcherAppsService ?: (reactApplicationContext.getSystemService(Context.LAUNCHER_APPS_SERVICE) as? LauncherApps)
                val myUser = android.os.Process.myUserHandle()
                val workProfile = userManager?.userProfiles?.firstOrNull { it != myUser }
                if (workProfile != null && launcherApps != null) {
                    val activity = launcherApps.getActivityList(packageName, workProfile).firstOrNull()
                    if (activity != null) {
                        launcherApps.startMainActivity(activity.componentName, workProfile, null, null)
                        return
                    }
                }
            } catch (e: Exception) {
                e.printStackTrace()
            }
        }
        launchApp(packageName)
    }

    @ReactMethod
    override fun openAppSettings(packageName: String?) {
        if (packageName.isNullOrBlank()) return
        launchIntentSafely(
            Intent(Settings.ACTION_APPLICATION_DETAILS_SETTINGS).apply {
                data = Uri.parse("package:$packageName")
            }
        )
    }

    @ReactMethod
    override fun openAppSettingsForProfile(packageName: String?, isWorkApp: Boolean) {
        if (packageName.isNullOrBlank()) return
        if (isWorkApp) {
            try {
                val userManager = reactApplicationContext.getSystemService(Context.USER_SERVICE) as? UserManager
                val launcherApps = launcherAppsService ?: (reactApplicationContext.getSystemService(Context.LAUNCHER_APPS_SERVICE) as? LauncherApps)
                val myUser = android.os.Process.myUserHandle()
                val workProfile = userManager?.userProfiles?.firstOrNull { it != myUser }
                if (workProfile != null && launcherApps != null) {
                    val activity = launcherApps.getActivityList(packageName, workProfile).firstOrNull()
                    if (activity != null) {
                        launcherApps.startAppDetailsActivity(activity.componentName, workProfile, null, null)
                        return
                    }
                }
            } catch (_: Exception) {}
        }
        openAppSettings(packageName)
    }

    @ReactMethod
    override fun uninstallApp(packageName: String?) {
        if (packageName.isNullOrBlank()) return
        launchIntentSafely(
            Intent(Intent.ACTION_DELETE).apply {
                data = Uri.parse("package:$packageName")
            }
        )
    }

    @ReactMethod
    override fun expandNotifications() {
        try {
            val statusBarService = reactApplicationContext.getSystemService("statusbar")
            val statusBarManager = Class.forName("android.app.StatusBarManager")
            val expand: Method = statusBarManager.getMethod("expandNotificationsPanel")
            expand.invoke(statusBarService)
        } catch (e: Exception) {
            try {
                val statusBarService = reactApplicationContext.getSystemService("statusbar")
                val statusBarManager = Class.forName("android.app.StatusBarManager")
                val expand: Method = statusBarManager.getMethod("expand")
                expand.invoke(statusBarService)
            } catch (fallbackEx: Exception) {
                fallbackEx.printStackTrace()
            }
        }
    }

    @ReactMethod
    override fun getBatteryLevel(promise: Promise) {
        try {
            val snapshot = readBatterySnapshot(null)
            if (snapshot != null && snapshot.first in 0..100) {
                promise.resolve(snapshot.first)
                return
            }
            val bm = reactApplicationContext.getSystemService(Context.BATTERY_SERVICE) as? BatteryManager
            val level = bm?.getIntProperty(BatteryManager.BATTERY_PROPERTY_CAPACITY) ?: -1
            promise.resolve(level)
        } catch (_: Exception) {
            promise.resolve(-1)
        }
    }

    @ReactMethod
    override fun isBatteryCharging(promise: Promise) {
        try {
            val snapshot = readBatterySnapshot(null)
            if (snapshot != null) {
                promise.resolve(snapshot.second)
                return
            }
            val bm = reactApplicationContext.getSystemService(Context.BATTERY_SERVICE) as? BatteryManager
            promise.resolve(bm?.isCharging == true)
        } catch (_: Exception) {
            promise.resolve(false)
        }
    }

    @ReactMethod
    override fun isDefaultLauncher(promise: Promise) {
        try {
            val intent = Intent(Intent.ACTION_MAIN).apply {
                addCategory(Intent.CATEGORY_HOME)
            }
            val resolveInfo = reactApplicationContext.packageManager.resolveActivity(
                intent,
                PackageManager.MATCH_DEFAULT_ONLY
            )
            val isDefault = resolveInfo?.activityInfo?.packageName == reactApplicationContext.packageName
            promise.resolve(isDefault)
        } catch (e: Exception) {
            promise.resolve(false)
        }
    }

    @ReactMethod
    override fun openDefaultLauncherSettings() {
        try {
            val intent = Intent(Settings.ACTION_HOME_SETTINGS).apply {
                addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
            }
            reactApplicationContext.startActivity(intent)
        } catch (e: Exception) {
            try {
                val intent = Intent(Settings.ACTION_SETTINGS).apply {
                    addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
                }
                reactApplicationContext.startActivity(intent)
            } catch (fallbackEx: Exception) {
                fallbackEx.printStackTrace()
            }
        }
    }

    @ReactMethod
    override fun getScreenTime(promise: Promise) {
        try {
            val appOps = reactApplicationContext.getSystemService(Context.APP_OPS_SERVICE) as AppOpsManager
            val mode = appOps.unsafeCheckOpNoThrow(
                AppOpsManager.OPSTR_GET_USAGE_STATS,
                android.os.Process.myUid(),
                reactApplicationContext.packageName
            )
            val hasPermission = mode == AppOpsManager.MODE_ALLOWED

            if (!hasPermission) {
                val result = JSONObject().apply {
                    put("hasPermission", false)
                    put("totalTimeInForeground", 0)
                    put("formattedTime", "")
                }
                promise.resolve(result.toString())
                return
            }

            val usageStatsManager = reactApplicationContext.getSystemService(Context.USAGE_STATS_SERVICE) as UsageStatsManager
            val calendar = Calendar.getInstance().apply {
                set(Calendar.HOUR_OF_DAY, 0)
                set(Calendar.MINUTE, 0)
                set(Calendar.SECOND, 0)
                set(Calendar.MILLISECOND, 0)
            }
            val startTime = calendar.timeInMillis
            val preStartTime = startTime - 24L * 60L * 60L * 1000L
            val endTime = System.currentTimeMillis()
            val selfPackage = reactApplicationContext.packageName

            val events = usageStatsManager.queryEvents(preStartTime, endTime)
            val event = UsageEvents.Event()
            val foregroundStartMap = mutableMapOf<String, Long>()
            var totalTimeMs: Long = 0

            while (events.hasNextEvent()) {
                events.getNextEvent(event)
                val pkg = event.packageName ?: continue
                if (pkg == selfPackage) continue

                if (event.timeStamp < startTime) {
                    when (event.eventType) {
                        UsageEvents.Event.ACTIVITY_RESUMED -> {
                            foregroundStartMap[pkg] = startTime
                        }
                        UsageEvents.Event.ACTIVITY_PAUSED,
                        UsageEvents.Event.ACTIVITY_STOPPED -> {
                            foregroundStartMap.remove(pkg)
                        }
                    }
                    continue
                }

                when (event.eventType) {
                    UsageEvents.Event.ACTIVITY_RESUMED -> {
                        if (!foregroundStartMap.containsKey(pkg)) {
                            foregroundStartMap[pkg] = event.timeStamp
                        }
                    }
                    UsageEvents.Event.ACTIVITY_PAUSED,
                    UsageEvents.Event.ACTIVITY_STOPPED -> {
                        val startedAt = foregroundStartMap.remove(pkg)
                        if (startedAt != null && event.timeStamp >= startedAt) {
                            totalTimeMs += (event.timeStamp - startedAt)
                        }
                    }
                }
            }

            for ((_, startedAt) in foregroundStartMap) {
                if (endTime > startedAt) {
                    totalTimeMs += (endTime - startedAt)
                }
            }

            val hours = totalTimeMs / (1000 * 60 * 60)
            val minutes = (totalTimeMs % (1000 * 60 * 60)) / (1000 * 60)
            val formattedTime = when {
                hours > 0 -> "${hours}h ${minutes}m"
                else -> "${minutes}m"
            }

            val result = JSONObject().apply {
                put("hasPermission", true)
                put("totalTimeInForeground", totalTimeMs)
                put("formattedTime", formattedTime)
            }
            promise.resolve(result.toString())
        } catch (e: Exception) {
            promise.reject("Error", e)
        }
    }

    private fun hasUsageStatsPermission(): Boolean {
        val appOps = reactApplicationContext.getSystemService(Context.APP_OPS_SERVICE) as AppOpsManager
        val mode = appOps.unsafeCheckOpNoThrow(
            AppOpsManager.OPSTR_GET_USAGE_STATS,
            android.os.Process.myUid(),
            reactApplicationContext.packageName
        )
        return mode == AppOpsManager.MODE_ALLOWED
    }

    @ReactMethod
    override fun openDigitalWellbeingOrUsageSettings() {
        if (!hasUsageStatsPermission()) {
            try {
                val intent = Intent(Settings.ACTION_USAGE_ACCESS_SETTINGS).apply {
                    data = Uri.parse("package:${reactApplicationContext.packageName}")
                    addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
                }
                reactApplicationContext.startActivity(intent)
                return
            } catch (e: Exception) {
                try {
                    val intent = Intent(Settings.ACTION_USAGE_ACCESS_SETTINGS).apply {
                        addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
                    }
                    reactApplicationContext.startActivity(intent)
                    return
                } catch (fallbackEx: Exception) {
                    fallbackEx.printStackTrace()
                }
            }
        }
        try {
            val intent = Intent().apply {
                action = Intent.ACTION_MAIN
                component = android.content.ComponentName(
                    "com.google.android.apps.wellbeing",
                    "com.google.android.apps.wellbeing.home.TopLevelSettingsActivity"
                )
                addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
            }
            reactApplicationContext.startActivity(intent)
        } catch (e: Exception) {
            try {
                val intent = Intent(Settings.ACTION_USAGE_ACCESS_SETTINGS).apply {
                    addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
                }
                reactApplicationContext.startActivity(intent)
            } catch (fallbackEx: Exception) {
                fallbackEx.printStackTrace()
            }
        }
    }

    private fun decodeSampledBitmap(bytes: ByteArray): Bitmap? {
        val metrics = reactApplicationContext.resources.displayMetrics
        val reqW = metrics.widthPixels
        val reqH = metrics.heightPixels
        val boundsOpts = BitmapFactory.Options().apply { inJustDecodeBounds = true }
        BitmapFactory.decodeByteArray(bytes, 0, bytes.size, boundsOpts)
        var inSampleSize = 1
        if (reqW > 0 && reqH > 0 && boundsOpts.outHeight > reqH && boundsOpts.outWidth > reqW) {
            val halfH = boundsOpts.outHeight / 2
            val halfW = boundsOpts.outWidth / 2
            while (halfH / inSampleSize >= reqH && halfW / inSampleSize >= reqW) {
                inSampleSize *= 2
            }
        }
        val decodeOpts = BitmapFactory.Options().apply { this.inSampleSize = inSampleSize }
        return BitmapFactory.decodeByteArray(bytes, 0, bytes.size, decodeOpts)
    }

    private fun scaleBitmapToScreen(source: Bitmap): Bitmap {
        val metrics = reactApplicationContext.resources.displayMetrics
        val targetW = metrics.widthPixels
        val targetH = metrics.heightPixels
        if (targetW <= 0 || targetH <= 0 || source.width <= 0 || source.height <= 0) {
            return source
        }
        val scale = maxOf(targetW.toFloat() / source.width, targetH.toFloat() / source.height)
        val scaledW = Math.round(source.width * scale)
        val scaledH = Math.round(source.height * scale)
        val resized = Bitmap.createScaledBitmap(source, scaledW, scaledH, true)
        val x = ((scaledW - targetW) / 2).coerceAtLeast(0)
        val y = ((scaledH - targetH) / 2).coerceAtLeast(0)
        val cropW = targetW.coerceAtMost(resized.width - x)
        val cropH = targetH.coerceAtMost(resized.height - y)
        if (cropW <= 0 || cropH <= 0) return resized
        val cropped = Bitmap.createBitmap(resized, x, y, cropW, cropH)
        if (cropped !== resized) {
            resized.recycle()
        }
        return cropped
    }

    @ReactMethod
    override fun setWallpaper(imageUrl: String?, setLockScreen: Boolean, promise: Promise) {
        if (imageUrl.isNullOrBlank() || (!imageUrl.startsWith("https://") && !imageUrl.startsWith("http://"))) {
            promise.reject("Error", "Invalid wallpaper URL")
            return
        }
        Thread {
            var connection: HttpURLConnection? = null
            try {
                val url = URL(imageUrl)
                connection = (url.openConnection() as HttpURLConnection).apply {
                    connectTimeout = 8000
                    readTimeout = 8000
                    instanceFollowRedirects = true
                    setRequestProperty("User-Agent", "NTLuncher/1.0")
                    connect()
                }
                if (connection.responseCode !in 200..299) {
                    promise.reject("Error", "Wallpaper request failed with HTTP ${connection.responseCode}")
                    return@Thread
                }
                val imageBytes = connection.inputStream.use { inputStream ->
                    inputStream.readBytes()
                }
                val bitmap = decodeSampledBitmap(imageBytes)
                if (bitmap == null) {
                    promise.reject("Error", "Failed to decode wallpaper image")
                    return@Thread
                }
                val scaledBitmap = scaleBitmapToScreen(bitmap)
                if (scaledBitmap !== bitmap) {
                    bitmap.recycle()
                }
                try {
                    val wallpaperManager = WallpaperManager.getInstance(reactApplicationContext)
                    if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.N) {
                        wallpaperManager.setBitmap(scaledBitmap, null, true, WallpaperManager.FLAG_SYSTEM)
                        if (setLockScreen) {
                            wallpaperManager.setBitmap(scaledBitmap, null, true, WallpaperManager.FLAG_LOCK)
                        }
                    } else {
                        wallpaperManager.setBitmap(scaledBitmap)
                    }
                } finally {
                    scaledBitmap.recycle()
                }
                promise.resolve(true)
            } catch (e: Exception) {
                e.printStackTrace()
                promise.reject("Error", e.message ?: "Failed to set wallpaper")
            } finally {
                connection?.disconnect()
            }
        }.start()
    }

    @ReactMethod
    override fun getIconPacks(promise: Promise) {
        try {
            val pm = reactApplicationContext.packageManager
            val iconPacks = JSONArray()
            val intent = Intent("com.novalauncher.THEME")
            val activities = pm.queryIntentActivities(intent, 0)

            for (ri in activities) {
                val obj = JSONObject().apply {
                    put("label", ri.loadLabel(pm).toString())
                    put("packageName", ri.activityInfo.packageName)
                }
                iconPacks.put(obj)
            }
            promise.resolve(iconPacks.toString())
        } catch (e: Exception) {
            promise.reject("Error", e)
        }
    }

    @ReactMethod
    override fun openClock(promise: Promise) {
        val intents = listOf(
            Intent(AlarmClock.ACTION_SHOW_ALARMS),
            Intent(AlarmClock.ACTION_SET_ALARM)
        )
        if (intents.any { launchIntentSafely(it) }) {
            promise.resolve(true)
            return
        }

        val launched = launchFirstMatchingPackage(
            listOf(
                "com.google.android.deskclock",
                "com.android.deskclock",
                "com.sec.android.app.clockpackage",
                "com.oneplus.deskclock",
                "com.miui.clock"
            )
        )
        promise.resolve(launched)
    }

    @ReactMethod
    override fun openCalendar(promise: Promise) {
        val intents = listOf(
            Intent.makeMainSelectorActivity(Intent.ACTION_MAIN, Intent.CATEGORY_APP_CALENDAR),
            Intent(Intent.ACTION_VIEW).apply {
                data = CalendarContract.CONTENT_URI.buildUpon().appendPath("time").build()
            }
        )
        if (intents.any { launchIntentSafely(it) }) {
            promise.resolve(true)
            return
        }

        val launched = launchFirstMatchingPackage(
            listOf(
                "com.google.android.calendar",
                "com.android.calendar",
                "com.samsung.android.calendar"
            )
        )
        promise.resolve(launched)
    }

    @ReactMethod
    override fun lockScreen(promise: Promise) {
        val service = LockScreenAccessibilityService.instance
        if (service != null && service.lockNow()) {
            promise.resolve(true)
            return
        }
        val enabledServices = Settings.Secure.getString(
            reactApplicationContext.contentResolver,
            Settings.Secure.ENABLED_ACCESSIBILITY_SERVICES,
        ) ?: ""
        val isServiceEnabled = enabledServices.contains(LockScreenAccessibilityService::class.java.name)
        if (!isServiceEnabled) {
            try {
                val intent = Intent(Settings.ACTION_ACCESSIBILITY_SETTINGS).apply {
                    addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
                }
                reactApplicationContext.startActivity(intent)
            } catch (_: Exception) {}
        }
        promise.resolve(false)
    }

    @ReactMethod
    override fun openAccessibilitySettings() {
        try {
            val intent = Intent(Settings.ACTION_ACCESSIBILITY_SETTINGS).apply {
                addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
            }
            reactApplicationContext.startActivity(intent)
        } catch (_: Exception) {}
    }

    @ReactMethod
    override fun setPortraitLock(locked: Boolean) {
        val activity = reactApplicationContext.currentActivity ?: return
        activity.runOnUiThread {
            activity.requestedOrientation = if (locked) {
                ActivityInfo.SCREEN_ORIENTATION_PORTRAIT
            } else {
                ActivityInfo.SCREEN_ORIENTATION_UNSPECIFIED
            }
        }
    }

    @ReactMethod
    override fun authenticateUser(title: String, subtitle: String, promise: Promise) {
        val keyguardManager = reactApplicationContext.getSystemService(Context.KEYGUARD_SERVICE) as? KeyguardManager
        if (keyguardManager == null || !keyguardManager.isKeyguardSecure) {
            promise.resolve(true)
            return
        }
        val activity = reactApplicationContext.currentActivity
        if (activity == null) {
            promise.resolve(false)
            return
        }
        @Suppress("DEPRECATION")
        val intent = keyguardManager.createConfirmDeviceCredentialIntent(title, subtitle)
        if (intent == null) {
            promise.resolve(true)
            return
        }
        authPromise?.resolve(false)
        authPromise = promise
        try {
            activity.startActivityForResult(intent, REQUEST_CODE_CONFIRM_CREDENTIAL)
        } catch (e: Exception) {
            authPromise = null
            promise.resolve(false)
        }
    }
}
