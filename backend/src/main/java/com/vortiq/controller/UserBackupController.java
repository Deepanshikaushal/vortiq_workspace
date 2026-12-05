package com.vortiq.controller;

import com.vortiq.dto.UserProfileDto;
import com.vortiq.model.UserLoginRecord;
import com.vortiq.model.WorkspaceMember;
import com.vortiq.repository.UserLoginRecordRepository;
import com.vortiq.repository.UserRepository;
import com.vortiq.repository.WorkspaceMemberRepository;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDateTime;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/admin/backups")
@CrossOrigin(origins = "*")
@Tag(name = "Account & Login Backup Records", description = "View persisted user accounts, workspace associations, and login records")
public class UserBackupController {

    private final UserRepository userRepository;
    private final WorkspaceMemberRepository workspaceMemberRepository;
    private final UserLoginRecordRepository userLoginRecordRepository;

    public UserBackupController(
            UserRepository userRepository,
            WorkspaceMemberRepository workspaceMemberRepository,
            UserLoginRecordRepository userLoginRecordRepository) {
        this.userRepository = userRepository;
        this.workspaceMemberRepository = workspaceMemberRepository;
        this.userLoginRecordRepository = userLoginRecordRepository;
    }

    @GetMapping("/users")
    @Operation(summary = "List all registered user accounts (passwords excluded)")
    public ResponseEntity<List<UserProfileDto>> getAllUserBackups() {
        List<UserProfileDto> users = userRepository.findAll().stream()
                .map(UserProfileDto::new)
                .toList();
        return ResponseEntity.ok(users);
    }

    @GetMapping("/login-records")
    @Operation(summary = "List recent login, registration, and reset records")
    public ResponseEntity<List<UserLoginRecord>> getLoginRecords() {
        return ResponseEntity.ok(userLoginRecordRepository.findTop100ByOrderByCreatedAtDesc());
    }

    @GetMapping("/summary")
    @Operation(summary = "Export combined backup summary of users, workspace associations, and login records")
    public ResponseEntity<Map<String, Object>> getBackupSummary() {
        List<UserProfileDto> users = userRepository.findAll().stream()
                .map(UserProfileDto::new)
                .toList();

        List<Map<String, Object>> associations = workspaceMemberRepository.findAll().stream()
                .map((WorkspaceMember wm) -> {
                    Map<String, Object> m = new HashMap<>();
                    m.put("workspaceId", wm.getWorkspace() != null ? wm.getWorkspace().getId() : null);
                    m.put("workspaceName", wm.getWorkspace() != null ? wm.getWorkspace().getName() : null);
                    m.put("userId", wm.getUser() != null ? wm.getUser().getId() : null);
                    m.put("userEmail", wm.getUser() != null ? wm.getUser().getEmail() : null);
                    m.put("userName", wm.getUser() != null ? wm.getUser().getName() : null);
                    m.put("userPhone", wm.getUser() != null ? wm.getUser().getPhone() : null);
                    m.put("role", wm.getRole() != null ? wm.getRole().name() : null);
                    m.put("joinedAt", wm.getJoinedAt());
                    return m;
                })
                .toList();

        List<UserLoginRecord> loginRecords = userLoginRecordRepository.findTop100ByOrderByCreatedAtDesc();

        Map<String, Object> summary = new HashMap<>();
        summary.put("exportedAt", LocalDateTime.now().toString());
        summary.put("totalUsers", users.size());
        summary.put("totalWorkspaceAssociations", associations.size());
        summary.put("totalLoginRecords", loginRecords.size());
        summary.put("users", users);
        summary.put("workspaceAssociations", associations);
        summary.put("loginRecords", loginRecords);
        return ResponseEntity.ok(summary);
    }
}
