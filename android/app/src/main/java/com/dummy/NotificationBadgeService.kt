package com.dummy

import android.service.notification.NotificationListenerService
import android.service.notification.StatusBarNotification
import java.util.concurrent.ConcurrentHashMap

class NotificationBadgeService : NotificationListenerService() {
    companion object {
        private val activePackages = ConcurrentHashMap.newKeySet<String>()

        @Volatile
        var onPackagesChanged: ((Set<String>) -> Unit)? = null

        fun getActivePackages(): Set<String> = activePackages.toSet()

        private fun isCountable(sbn: StatusBarNotification, selfPkg: String): Boolean {
            if (sbn.packageName == selfPkg) return false
            if (sbn.isOngoing) return false
            return true
        }
    }

    private fun refreshFromActive() {
        try {
            val current = activeNotifications ?: return
            activePackages.clear()
            current.forEach { sbn ->
                if (isCountable(sbn, packageName)) {
                    activePackages.add(sbn.packageName)
                }
            }
            onPackagesChanged?.invoke(activePackages.toSet())
        } catch (_: Exception) {
        }
    }

    override fun onListenerConnected() {
        super.onListenerConnected()
        refreshFromActive()
    }

    override fun onNotificationPosted(sbn: StatusBarNotification?) {
        super.onNotificationPosted(sbn)
        if (sbn != null && isCountable(sbn, packageName)) {
            if (activePackages.add(sbn.packageName)) {
                onPackagesChanged?.invoke(activePackages.toSet())
            }
        }
    }

    override fun onNotificationRemoved(sbn: StatusBarNotification?) {
        super.onNotificationRemoved(sbn)
        if (sbn != null) {
            refreshFromActive()
        }
    }

    override fun onListenerDisconnected() {
        super.onListenerDisconnected()
        activePackages.clear()
        onPackagesChanged?.invoke(emptySet())
    }
}

