package com.reusehub.reusehub.service;

import com.reusehub.reusehub.config.JwtService;
import com.reusehub.reusehub.config.LoginThrottle;
import com.reusehub.reusehub.dto.Dtos.*;
import com.reusehub.reusehub.exception.ApiException;
import com.reusehub.reusehub.model.User;
import com.reusehub.reusehub.repository.UserRepository;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;

@Service
@Transactional
public class AuthService {

    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;
    private final JwtService jwtService;
    private final LoginThrottle throttle;

    public AuthService(UserRepository userRepository, PasswordEncoder passwordEncoder,
                       JwtService jwtService, LoginThrottle throttle) {
        this.userRepository = userRepository;
        this.passwordEncoder = passwordEncoder;
        this.jwtService = jwtService;
        this.throttle = throttle;
    }

    public AuthResponse register(RegisterRequest in) {
        String email = in.email().trim().toLowerCase();
        if (userRepository.existsByEmailIgnoreCase(email)) {
            throw ApiException.conflict("This email is already registered");
        }
        User user = new User();
        user.setName(in.name().trim());
        user.setEmail(email);
        user.setPassword(passwordEncoder.encode(in.password()));
        user.setCollege(blankToNull(in.college()));
        user.setLocation(blankToNull(in.location()));
        user.setRole("USER");
        user.setCreatedAt(Instant.now());
        user = userRepository.save(user);
        return new AuthResponse(jwtService.generate(user), toDto(user));
    }

    public AuthResponse login(LoginRequest in) {
        String email = in.email().trim().toLowerCase();
        throttle.checkAllowed(email);

        User user = userRepository.findByEmailIgnoreCase(email).orElse(null);
        if (user == null || !passwordEncoder.matches(in.password(), user.getPassword())) {
            throttle.recordFailure(email);
            throw ApiException.unauthorized("Invalid email or password");
        }
        throttle.reset(email);
        return new AuthResponse(jwtService.generate(user), toDto(user));
    }

    @Transactional(readOnly = true)
    public UserDto me(Long userId) {
        return toDto(load(userId));
    }

    public UserDto updateProfile(Long userId, UpdateProfileRequest in) {
        User user = load(userId);
        user.setName(in.name().trim());
        user.setCollege(blankToNull(in.college()));
        user.setLocation(blankToNull(in.location()));
        return toDto(userRepository.save(user));
    }

    private User load(Long userId) {
        return userRepository.findById(userId).orElseThrow(() -> ApiException.unauthorized("Account not found"));
    }

    public static UserDto toDto(User u) {
        return new UserDto(u.getId(), u.getName(), u.getEmail(), u.getCollege(), u.getLocation(), u.getCreatedAt());
    }

    private static String blankToNull(String s) {
        return s == null || s.isBlank() ? null : s.trim();
    }
}
