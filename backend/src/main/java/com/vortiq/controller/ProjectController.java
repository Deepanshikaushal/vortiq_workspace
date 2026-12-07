package com.vortiq.controller;

import com.vortiq.model.Project;
import com.vortiq.model.User;
import com.vortiq.model.Workspace;
import com.vortiq.repository.ProjectRepository;
import com.vortiq.repository.UserRepository;
import com.vortiq.repository.WorkspaceRepository;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/projects")
@CrossOrigin(origins = "*")
public class ProjectController {

    private final ProjectRepository projectRepository;
    private final WorkspaceRepository workspaceRepository;
    private final UserRepository userRepository;

    public ProjectController(
            ProjectRepository projectRepository,
            WorkspaceRepository workspaceRepository,
            UserRepository userRepository) {
        this.projectRepository = projectRepository;
        this.workspaceRepository = workspaceRepository;
        this.userRepository = userRepository;
    }

    private User getAuthenticatedUser(Authentication authentication) {
        if (authentication == null || !authentication.isAuthenticated() || "anonymousUser".equals(authentication.getPrincipal())) {
            return null;
        }
        return userRepository.findByEmail(authentication.getName()).orElse(null);
    }

    private List<Long> getAuthorizedWorkspaceIds(User user) {
        if (user == null) return List.of();
        return workspaceRepository.findAllUserWorkspaces(user.getId()).stream()
                .map(Workspace::getId)
                .toList();
    }

    private boolean isAuthorizedWorkspace(User user, Long workspaceId) {
        if (user == null || workspaceId == null) return false;
        boolean isAdmin = user.getRole() != null && user.getRole().toUpperCase().contains("ADMIN");
        return isAdmin || getAuthorizedWorkspaceIds(user).contains(workspaceId);
    }

    @GetMapping
    public List<Project> getProjects(
            @RequestParam(required = false) Long workspaceId,
            Authentication authentication) {
        User user = getAuthenticatedUser(authentication);
        if (user == null) {
            return List.of();
        }
        boolean isAdmin = user.getRole() != null && user.getRole().toUpperCase().contains("ADMIN");
        if (workspaceId != null) {
            if (!isAuthorizedWorkspace(user, workspaceId)) {
                return List.of();
            }
            return projectRepository.findByWorkspaceId(workspaceId);
        }
        List<Long> allowedIds = getAuthorizedWorkspaceIds(user);
        if (isAdmin && allowedIds.isEmpty()) {
            return projectRepository.findAll();
        }
        if (allowedIds.isEmpty()) {
            return projectRepository.findByUserId(user.getId());
        }
        return projectRepository.findByWorkspaceIdIn(allowedIds);
    }

    @PostMapping
    public ResponseEntity<Project> createProject(@RequestBody Project project, Authentication authentication) {
        User creator = getAuthenticatedUser(authentication);
        if (creator == null) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED).build();
        }
        project.setCreatedBy(creator);
        project.setUser(creator);

        Long targetWsId = project.getWorkspaceId();
        if (targetWsId != null) {
            if (!isAuthorizedWorkspace(creator, targetWsId)) {
                return ResponseEntity.status(HttpStatus.FORBIDDEN).build();
            }
            workspaceRepository.findById(targetWsId).ifPresent(project::setWorkspace);
        } else {
            List<Workspace> userWorkspaces = workspaceRepository.findAllUserWorkspaces(creator.getId());
            if (!userWorkspaces.isEmpty()) {
                project.setWorkspace(userWorkspaces.get(0));
            }
        }
        Project saved = projectRepository.save(project);
        return ResponseEntity.status(HttpStatus.CREATED).body(saved);
    }

    @GetMapping("/{id}")
    public ResponseEntity<Project> getProjectById(@PathVariable Long id, Authentication authentication) {
        User user = getAuthenticatedUser(authentication);
        return projectRepository.findById(id)
                .filter(p -> p.getWorkspaceId() == null || isAuthorizedWorkspace(user, p.getWorkspaceId()) || (user != null && p.getUser() != null && user.getId().equals(p.getUser().getId())))
                .map(ResponseEntity::ok)
                .orElse(ResponseEntity.notFound().build());
    }

    @PutMapping("/{id}")
    public ResponseEntity<Project> updateProject(
            @PathVariable Long id,
            @RequestBody Project updated,
            Authentication authentication) {
        User user = getAuthenticatedUser(authentication);
        return projectRepository.findById(id)
                .map(existing -> {
                    if (existing.getWorkspaceId() != null && !isAuthorizedWorkspace(user, existing.getWorkspaceId())) {
                        return ResponseEntity.status(HttpStatus.FORBIDDEN).<Project>build();
                    }
                    existing.setName(updated.getName());
                    existing.setDescription(updated.getDescription());
                    if (updated.getColorCode() != null) {
                        existing.setColorCode(updated.getColorCode());
                    }
                    if (updated.getWorkspaceId() != null && isAuthorizedWorkspace(user, updated.getWorkspaceId())) {
                        workspaceRepository.findById(updated.getWorkspaceId()).ifPresent(existing::setWorkspace);
                    }
                    return ResponseEntity.ok(projectRepository.save(existing));
                })
                .orElse(ResponseEntity.notFound().build());
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> deleteProject(@PathVariable Long id, Authentication authentication) {
        User user = getAuthenticatedUser(authentication);
        Project existing = projectRepository.findById(id).orElse(null);
        if (existing == null) {
            return ResponseEntity.notFound().build();
        }
        if (existing.getWorkspaceId() != null && !isAuthorizedWorkspace(user, existing.getWorkspaceId())) {
            return ResponseEntity.status(HttpStatus.FORBIDDEN).build();
        }
        projectRepository.deleteById(id);
        return ResponseEntity.noContent().build();
    }
}
