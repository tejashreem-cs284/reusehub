package com.reusehub.reusehub.config;

import com.reusehub.reusehub.exception.ApiException;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Component;

import java.util.concurrent.ConcurrentHashMap;

/** Very small brute-force protection: 8 wrong passwords per e-mail every 10 minutes. */
@Component
public class LoginThrottle {

    private static final int MAX_FAILURES = 8;
    private static final long WINDOW_MILLIS = 10 * 60 * 1000L;

    private record Attempts(int count, long windowStart) {
    }

    private final ConcurrentHashMap<String, Attempts> attempts = new ConcurrentHashMap<>();

    public void checkAllowed(String email) {
        Attempts a = attempts.get(email);
        if (a != null && System.currentTimeMillis() - a.windowStart() < WINDOW_MILLIS && a.count() >= MAX_FAILURES) {
            throw new ApiException(HttpStatus.TOO_MANY_REQUESTS, "Too many failed attempts. Try again in a few minutes.");
        }
    }

    public void recordFailure(String email) {
        long now = System.currentTimeMillis();
        attempts.merge(email, new Attempts(1, now), (old, ignored) ->
                now - old.windowStart() >= WINDOW_MILLIS
                        ? new Attempts(1, now)
                        : new Attempts(old.count() + 1, old.windowStart()));
    }

    public void reset(String email) {
        attempts.remove(email);
    }
}
