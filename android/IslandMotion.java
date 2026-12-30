package in.sangam.player;

/** Normalized timeline. Closing plays the same continuous path in reverse. */
final class IslandMotion {
    static final int IDLE_MS = 4000;
    static final int DURATION_MS = 620;
    float width, height, centerY, compactAlpha, playerAlpha, radius;

    static float smooth(float t) {
        float x = Math.max(0f, Math.min(1f, t));
        return x*x*(3f-2f*x);
    }

    void sample(float progress, float availableDp) {
        float pinch = smooth(progress / .34f);
        float spread = smooth((progress - .34f) / .66f);
        float drop = smooth(progress / .72f);
        width = 60 - 32*pinch + (availableDp - 28)*spread;
        height = 22 + 6*pinch + 84*spread;
        centerY = 16 + 71*drop;
        radius = Math.min(height/2, 31);
        compactAlpha = 1 - smooth(progress/.23f);
        playerAlpha = smooth((progress-.62f)/.38f);
    }
}
