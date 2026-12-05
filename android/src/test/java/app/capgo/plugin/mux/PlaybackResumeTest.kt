package app.capgo.plugin.mux

import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertNull
import org.junit.Assert.assertTrue
import org.junit.Test

class PlaybackResumeTest {

    @Test
    fun savedPositionWinsOverStartTime() {
        assertEquals(42_500L, PlaybackResume.initialPositionMs(42_500L, 10.0))
    }

    @Test
    fun startTimeIsUsedOnFirstLaunch() {
        assertEquals(10_000L, PlaybackResume.initialPositionMs(null, 10.0))
        assertEquals(1_500L, PlaybackResume.initialPositionMs(null, 1.5))
    }

    @Test
    fun noSeekWithoutValidPosition() {
        assertNull(PlaybackResume.initialPositionMs(null, Double.NaN))
        assertNull(PlaybackResume.initialPositionMs(null, -1.0))
        assertNull(PlaybackResume.initialPositionMs(-1L, Double.POSITIVE_INFINITY))
    }

    @Test
    fun playStateSurvivesRecreation() {
        assertFalse(PlaybackResume.playWhenReady(false, true))
        assertTrue(PlaybackResume.playWhenReady(true, false))
        assertTrue(PlaybackResume.playWhenReady(null, true))
        assertFalse(PlaybackResume.playWhenReady(null, false))
    }

    @Test
    fun configurationChangeIsNotADismissal() {
        assertFalse(PlaybackResume.shouldNotifyDismissal(isChangingConfigurations = true))
        assertTrue(PlaybackResume.shouldNotifyDismissal(isChangingConfigurations = false))
    }
}
