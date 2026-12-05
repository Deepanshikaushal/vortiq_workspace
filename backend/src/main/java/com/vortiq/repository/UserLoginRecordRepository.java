package com.vortiq.repository;

import com.vortiq.model.UserLoginRecord;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface UserLoginRecordRepository extends JpaRepository<UserLoginRecord, Long> {
    List<UserLoginRecord> findTop100ByOrderByCreatedAtDesc();
    List<UserLoginRecord> findByEmailOrderByCreatedAtDesc(String email);
}
