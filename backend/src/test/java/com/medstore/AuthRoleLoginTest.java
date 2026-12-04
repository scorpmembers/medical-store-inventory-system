package com.medstore;

import com.medstore.dto.AuthResponse;
import com.medstore.dto.LoginRequest;
import com.medstore.model.Role;
import com.medstore.model.Store;
import com.medstore.model.User;
import com.medstore.repository.StoreRepository;
import com.medstore.repository.UserRepository;
import com.medstore.security.CustomUserDetails;
import com.medstore.security.JwtUtil;
import com.medstore.service.AuthService;
import org.junit.jupiter.api.Test;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.BadCredentialsException;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.Authentication;
import org.springframework.test.util.ReflectionTestUtils;

import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

class AuthRoleLoginTest {

    @Test
    void selectedAdminLoginRejectsValidStaffCredentials() {
        User staff = user(Role.ROLE_STAFF, "staff@example.com");
        AuthService service = serviceFor(staff);
        LoginRequest request = new LoginRequest(staff.getEmail(), "password");
        request.setExpectedRole(Role.ROLE_ADMIN);

        assertThrows(BadCredentialsException.class, () -> service.login(request));
    }

    @Test
    void selectedAdminLoginAcceptsAdminAccount() {
        assertLoginSucceeds(Role.ROLE_ADMIN, "admin@example.com");
    }

    @Test
    void selectedStaffLoginAcceptsStaffAccount() {
        assertLoginSucceeds(Role.ROLE_STAFF, "staff@example.com");
    }

    private void assertLoginSucceeds(Role role, String email) {
        AuthService service = serviceFor(user(role, email));
        LoginRequest request = new LoginRequest(email, "password");
        request.setExpectedRole(role);

        AuthResponse response = service.login(request);

        assertEquals(role, response.getRole());
        assertEquals("test-token", response.getToken());
    }

    private AuthService serviceFor(User user) {
        UserRepository userRepository = mock(UserRepository.class);
        AuthenticationManager authenticationManager = mock(AuthenticationManager.class);
        when(userRepository.findByEmail(user.getEmail())).thenReturn(Optional.of(user));
        CustomUserDetails principal = new CustomUserDetails(user);
        when(authenticationManager.authenticate(any(UsernamePasswordAuthenticationToken.class)))
                .thenReturn(new UsernamePasswordAuthenticationToken(principal, null, principal.getAuthorities()));
        JwtUtil jwtUtil = new JwtUtil() {
            @Override
            public String generateToken(Authentication authentication) {
                return "test-token";
            }
        };

        AuthService service = new AuthService();
        ReflectionTestUtils.setField(service, "userRepository", userRepository);
        ReflectionTestUtils.setField(service, "storeRepository", mock(StoreRepository.class));
        ReflectionTestUtils.setField(service, "authenticationManager", authenticationManager);
        ReflectionTestUtils.setField(service, "jwtUtil", jwtUtil);
        return service;
    }

    private User user(Role role, String email) {
        User user = new User();
        user.setId(5L);
        user.setName(role == Role.ROLE_ADMIN ? "Store Admin" : "Store Staff");
        user.setEmail(email);
        user.setPassword("encoded-password");
        user.setRole(role);
        user.setActive(true);
        Store store = new Store();
        store.setId(2L);
        store.setStoreName("Example Store");
        store.setActive(true);
        user.setStore(store);
        return user;
    }
}
