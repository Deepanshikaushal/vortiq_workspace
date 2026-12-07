package com.vortiq.controller;

import com.vortiq.model.Project;
import com.vortiq.model.Task;
import com.vortiq.model.TaskPriority;
import com.vortiq.model.TaskStatus;
import com.vortiq.model.User;
import com.vortiq.model.Workspace;
import com.vortiq.repository.*;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.util.*;
import java.util.stream.Collectors;

@RestController
@RequestMapping("/api/analytics")
@CrossOrigin(origins = "*")
public class AnalyticsController {

    @Autowired
    private TaskRepository taskRepository;

    @Autowired
    private ProjectRepository projectRepository;

    @Autowired
    private UserRepository userRepository;

    @Autowired
    private WorkspaceRepository workspaceRepository;

    @Autowired
    private WorkspaceMemberRepository workspaceMemberRepository;

    @Autowired
    private EmployeeProfileRepository employeeRepository;

    @Autowired
    private ExpenseRepository expenseRepository;

    @Autowired
    private IncomeTransactionRepository incomeRepository;

    @GetMapping("/kpi")
    public ResponseEntity<Map<String, Object>> getKpiOverview(
            @RequestParam(required = false) Long workspaceId,
            Authentication authentication) {
        Map<String, Object> kpis = new HashMap<>();

        User currentUser = (authentication != null && authentication.isAuthenticated() && !"anonymousUser".equals(authentication.getPrincipal()))
                ? userRepository.findByEmail(authentication.getName()).orElse(null)
                : null;

        List<Long> allowedWsIds = currentUser != null
                ? workspaceRepository.findAllUserWorkspaces(currentUser.getId()).stream().map(Workspace::getId).toList()
                : List.of();
        boolean isAdmin = currentUser != null && currentUser.getRole() != null && currentUser.getRole().toUpperCase().contains("ADMIN");

        List<Task> scopedTasks;
        List<Project> scopedProjects;
        long memberCount = 1L;

        if (workspaceId != null) {
            if (!isAdmin && !allowedWsIds.contains(workspaceId)) {
                scopedTasks = List.of();
                scopedProjects = List.of();
                memberCount = 0L;
            } else {
                scopedTasks = taskRepository.findByWorkspaceId(workspaceId);
                scopedProjects = projectRepository.findByWorkspaceId(workspaceId);
                memberCount = workspaceMemberRepository.findByWorkspaceId(workspaceId).size();
            }
        } else if (!allowedWsIds.isEmpty()) {
            Long primaryWsId = allowedWsIds.get(0);
            scopedTasks = taskRepository.filterTasksByWorkspaceIds(allowedWsIds, null, null, null, null);
            scopedProjects = projectRepository.findByWorkspaceIdIn(allowedWsIds);
            memberCount = workspaceMemberRepository.findByWorkspaceId(primaryWsId).size();
        } else if (isAdmin) {
            scopedTasks = taskRepository.findAll();
            scopedProjects = projectRepository.findAll();
            memberCount = userRepository.count();
        } else {
            scopedTasks = List.of();
            scopedProjects = List.of();
            memberCount = currentUser != null ? 1L : 0L;
        }

        long totalTasks = scopedTasks.size();
        long completedTasks = scopedTasks.stream().filter(t -> t.getStatus() == TaskStatus.COMPLETED).count();
        long inProgressTasks = scopedTasks.stream().filter(t -> t.getStatus() == TaskStatus.IN_PROGRESS).count();
        long todoTasks = scopedTasks.stream().filter(t -> t.getStatus() == TaskStatus.TODO).count();
        long blockedTasks = scopedTasks.stream().filter(t -> t.getStatus() == TaskStatus.BLOCKED).count();

        double completionRate = totalTasks > 0 ? ((double) completedTasks / totalTasks) * 100.0 : 0.0;

        kpis.put("totalTasks", totalTasks);
        kpis.put("completedTasks", completedTasks);
        kpis.put("inProgressTasks", inProgressTasks);
        kpis.put("todoTasks", todoTasks);
        kpis.put("blockedTasks", blockedTasks);
        kpis.put("completionRate", Math.round(completionRate * 10.0) / 10.0);

        kpis.put("totalProjects", scopedProjects.size());
        kpis.put("activeProjects", scopedProjects.size());

        kpis.put("totalUsers", memberCount);
        kpis.put("totalEmployees", (isAdmin && (workspaceId == null || workspaceId == 1L)) ? employeeRepository.count() : memberCount);

        Map<String, Long> priorityMap = new HashMap<>();
        priorityMap.put("URGENT", scopedTasks.stream().filter(t -> t.getPriority() == TaskPriority.URGENT).count());
        priorityMap.put("HIGH", scopedTasks.stream().filter(t -> t.getPriority() == TaskPriority.HIGH).count());
        priorityMap.put("MEDIUM", scopedTasks.stream().filter(t -> t.getPriority() == TaskPriority.MEDIUM).count());
        priorityMap.put("LOW", scopedTasks.stream().filter(t -> t.getPriority() == TaskPriority.LOW).count());
        kpis.put("priorityDistribution", priorityMap);

        Map<String, Long> workloadMap = scopedTasks.stream()
                .filter(t -> t.getAssignee() != null && !t.getAssignee().trim().isEmpty())
                .collect(Collectors.groupingBy(Task::getAssignee, Collectors.counting()));
        kpis.put("assigneeWorkload", workloadMap);

        boolean includeGlobalErpFinance = isAdmin && (workspaceId == null || workspaceId == 1L);
        Double totalRevenue = includeGlobalErpFinance
                ? incomeRepository.findAll().stream()
                    .filter(i -> "PAID".equalsIgnoreCase(i.getPaymentStatus()))
                    .mapToDouble(i -> i.getAmount() != null ? i.getAmount() : 0.0)
                    .sum()
                : 0.0;
        Double totalExpense = includeGlobalErpFinance
                ? expenseRepository.findAll().stream()
                    .filter(e -> "APPROVED".equalsIgnoreCase(e.getStatus()))
                    .mapToDouble(e -> e.getAmount() != null ? e.getAmount() : 0.0)
                    .sum()
                : 0.0;
        kpis.put("totalRevenue", totalRevenue);
        kpis.put("totalExpense", totalExpense);
        kpis.put("netIncome", totalRevenue - totalExpense);

        return ResponseEntity.ok(kpis);
    }
}
