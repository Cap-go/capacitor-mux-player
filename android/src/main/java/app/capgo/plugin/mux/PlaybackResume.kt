package app.capgo.plugin.mux

/**
 * Pure helpers that decide how [MuxPlayerActivity] resumes after the system recreates it
 * (for example a fold/unfold or display change that is not covered by `android:configChanges`).
 */
internal object PlaybackResume {

    /**
     * Position to seek to when the player is created. A position saved before a recreation wins over
     * the caller's `startTime`, so folding the device does not restart the video.
     */
    fun initialPositionMs(savedPositionMs: Long?, startTimeSeconds: Double): Long? {
        if (savedPositionMs != null && savedPositionMs >= 0) {
            return savedPositionMs
        }
        if (startTimeSeconds.isNaN() || startTimeSeconds.isInfinite() || startTimeSeconds < 0) {
            return null
        }
        return (startTimeSeconds * 1000).toLong()
    }

    /** Whether playback should start: keep the user's play/pause state across a recreation. */
    fun playWhenReady(savedPlayWhenReady: Boolean?, autoPlay: Boolean): Boolean = savedPlayWhenReady ?: autoPlay

    /**
     * A destroy caused by a configuration change is immediately followed by a new instance, so it must
     * not be reported to JavaScript as the user dismissing the player.
     */
    fun shouldNotifyDismissal(isChangingConfigurations: Boolean): Boolean = !isChangingConfigurations
}
