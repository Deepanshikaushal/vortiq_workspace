import React, { useState, useEffect } from 'react';
import { Bell, Check, X } from 'lucide-react';
import { getAuthHeaders } from '../services/api';

const API_BASE = '/api/notifications';

export default function NotificationsDrawer({ isOpen, onClose, currentUser }) {
  const [notifications, setNotifications] = useState([]);
  const [loading, setLoading] = useState(false);
  const targetUserId = currentUser?.id || 1;

  useEffect(() => {
    if (isOpen) {
      fetchNotifications();
    }
  }, [isOpen, targetUserId]);

  const fetchNotifications = async () => {
    setLoading(true);
    try {
      const response = await fetch(`${API_BASE}?userId=${encodeURIComponent(targetUserId)}`, {
        headers: getAuthHeaders()
      });
      if (!response.ok) {
        setNotifications([]);
        return;
      }
      const res = await response.json();
      setNotifications(Array.isArray(res) ? res : []);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleMarkAsRead = async (id) => {
    try {
      await fetch(`${API_BASE}/${id}/read`, {
        method: 'PATCH',
        headers: getAuthHeaders()
      });
      setNotifications((prev) => prev.map((n) => (n.id === id ? { ...n, isRead: true } : n)));
    } catch (err) {
      console.error(err);
    }
  };

  const handleMarkAllRead = async () => {
    try {
      await fetch(`${API_BASE}/mark-all-read?userId=${encodeURIComponent(targetUserId)}`, {
        method: 'POST',
        headers: getAuthHeaders()
      });
      setNotifications((prev) => prev.map((n) => ({ ...n, isRead: true })));
    } catch (err) {
      console.error(err);
    }
  };

  if (!isOpen) return null;

  return (
    <div
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 110,
        backgroundColor: 'rgba(5, 8, 16, 0.7)',
        backdropFilter: 'blur(6px)',
        display: 'flex',
        justifyContent: 'flex-end'
      }}
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        style={{
          width: '100%',
          maxWidth: '420px',
          height: '100%',
          backgroundColor: '#0e1422',
          borderLeft: '1px solid var(--border-color)',
          boxShadow: '-12px 0 36px rgba(0, 0, 0, 0.55)',
          padding: '1.25rem',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
          gap: '1rem'
        }}
      >
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem', flex: 1, overflowY: 'auto', minHeight: 0 }}>
          <div style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            borderBottom: '1px solid var(--border-color)',
            paddingBottom: '0.85rem'
          }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <Bell size={18} color="#818cf8" />
              <h2 style={{ fontSize: '1.05rem', fontWeight: 700, color: '#f8fafc', margin: 0 }}>
                Notifications
              </h2>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem' }}>
              <button
                onClick={handleMarkAllRead}
                className="btn btn-ghost"
                style={{ fontSize: '0.75rem', padding: '0.3rem 0.55rem', color: '#818cf8' }}
              >
                Mark all read
              </button>
              <button
                onClick={onClose}
                className="btn btn-ghost"
                style={{ padding: '0.35rem', borderRadius: '6px' }}
                aria-label="Close notifications"
              >
                <X size={16} />
              </button>
            </div>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.65rem' }}>
            {loading && notifications.length === 0 ? (
              <div style={{ textAlign: 'center', padding: '2.5rem 1rem', color: 'var(--text-muted)', fontSize: '0.85rem' }}>
                Loading notifications...
              </div>
            ) : notifications.map((n) => (
              <div
                key={n.id}
                style={{
                  padding: '0.85rem 1rem',
                  borderRadius: '10px',
                  backgroundColor: n.isRead ? 'rgba(19, 27, 46, 0.45)' : 'rgba(99, 102, 241, 0.08)',
                  border: n.isRead ? '1px solid var(--border-subtle)' : '1px solid rgba(99, 102, 241, 0.35)',
                  opacity: n.isRead ? 0.78 : 1
                }}
              >
                <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: '0.5rem' }}>
                  <div style={{ fontWeight: 600, fontSize: '0.85rem', color: '#f8fafc' }}>{n.title}</div>
                  {!n.isRead && (
                    <button
                      onClick={() => handleMarkAsRead(n.id)}
                      className="btn btn-ghost"
                      style={{ padding: '0.2rem', color: '#818cf8' }}
                      title="Mark as read"
                    >
                      <Check size={14} />
                    </button>
                  )}
                </div>
                <p style={{ fontSize: '0.78rem', color: 'var(--text-muted)', margin: '0.35rem 0 0', lineHeight: 1.45 }}>
                  {n.message}
                </p>
                <div style={{ fontSize: '0.68rem', color: 'var(--text-dim)', marginTop: '0.45rem', fontFamily: 'var(--font-mono)' }}>
                  {n.createdAt ? new Date(n.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : 'Just now'}
                </div>
              </div>
            ))}
            {!loading && notifications.length === 0 && (
              <div style={{ textAlign: 'center', padding: '3rem 1rem', color: 'var(--text-dim)', fontSize: '0.85rem' }}>
                No notifications yet. You're all caught up!
              </div>
            )}
          </div>
        </div>

        <button
          onClick={onClose}
          className="btn btn-secondary"
          style={{ width: '100%', justifyContent: 'center', padding: '0.6rem 1rem' }}
        >
          Close Panel
        </button>
      </div>
    </div>
  );
}
