package com.reusehub.reusehub.util;

import com.reusehub.reusehub.exception.ApiException;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;

/** Reads the logged-in user's id (put there by JwtAuthFilter). */
public final class CurrentUser {

    private CurrentUser() {
    }

    /** id of the logged-in user or null for visitors */
    public static Long idOrNull() {
        Authentication auth = SecurityContextHolder.getContext().getAuthentication();
        if (auth != null && auth.getPrincipal() instanceof Long id) {
            return id;
        }
        return null;
    }

    public static Long id() {
        Long id = idOrNull();
        if (id == null) {
            throw ApiException.unauthorized("Please log in to continue");
        }
        return id;
    }
}
