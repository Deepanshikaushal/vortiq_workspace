import React, { useState, useEffect } from 'react';
import { FileText, Folder, Upload, Download, Trash2, RefreshCw } from 'lucide-react';
import { getAuthHeaders } from '../services/api';

const API_BASE = '/api/erp/documents';
const CATEGORIES = ['ALL', 'ARCHITECTURE', 'CONTRACT', 'SPECIFICATION', 'REPORT', 'DESIGN'];

export default function DocumentVaultView({ currentUser }) {
  const [documents, setDocuments] = useState([]);
  const [selectedCategory, setSelectedCategory] = useState('ALL');
  const [stats, setStats] = useState({ totalFiles: 0, categoriesCount: 0 });
  const [loading, setLoading] = useState(true);
  const [showUploadModal, setShowUploadModal] = useState(false);
  const [newDoc, setNewDoc] = useState({
    fileName: '',
    fileType: 'PDF',
    fileSize: '2.4 MB',
    category: 'SPECIFICATION',
    version: 'v1.0',
    fileUrl: '/docs/spec_v1.pdf'
  });

  useEffect(() => {
    fetchDocuments();
  }, [selectedCategory]);

  const fetchDocuments = async () => {
    setLoading(true);
    try {
      const url = selectedCategory === 'ALL'
        ? API_BASE
        : `${API_BASE}?category=${encodeURIComponent(selectedCategory)}`;

      const [statsRes, docsRes] = await Promise.all([
        fetch(`${API_BASE}/stats`, { headers: getAuthHeaders() }).then((r) => (r.ok ? r.json() : {})).catch(() => ({})),
        fetch(url, { headers: getAuthHeaders() }).then((r) => (r.ok ? r.json() : [])).catch(() => [])
      ]);
      setStats(statsRes || {});
      setDocuments(Array.isArray(docsRes) ? docsRes : []);
    } catch (err) {
      console.error('Error fetching documents:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleUpload = async (e) => {
    e.preventDefault();
    try {
      const res = await fetch(API_BASE, {
        method: 'POST',
        headers: getAuthHeaders(),
        body: JSON.stringify({
          ...newDoc,
          uploadedBy: currentUser?.name || 'Workspace User',
          projectId: 1
        })
      });
      if (res.ok) {
        setShowUploadModal(false);
        setNewDoc({
          fileName: '',
          fileType: 'PDF',
          fileSize: '2.4 MB',
          category: 'SPECIFICATION',
          version: 'v1.0',
          fileUrl: '/docs/spec_v1.pdf'
        });
        fetchDocuments();
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleDownloadManifest = (doc) => {
    const content = [
      `VortiQ Studio - Enterprise Document Vault Record`,
      `=================================================`,
      `File Name   : ${doc.fileName}`,
      `Category    : ${doc.category}`,
      `Format      : ${doc.fileType || 'PDF'}`,
      `Version     : ${doc.version}`,
      `Size        : ${doc.fileSize}`,
      `Uploaded By : ${doc.uploadedBy || 'Workspace User'}`,
      `Reference   : ${doc.fileUrl || 'N/A'}`
    ].join('\n');
    const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `${(doc.fileName || 'artifact').replace(/[^a-zA-Z0-9._-]/g, '_')}_record.txt`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Are you sure you want to delete this document from the vault?')) return;
    try {
      await fetch(`${API_BASE}/${id}`, {
        method: 'DELETE',
        headers: getAuthHeaders()
      });
      fetchDocuments();
    } catch (err) {
      console.error(err);
    }
  };

  return (
    <div style={{ padding: '0.5rem 0', maxWidth: '1400px', margin: '0 auto', display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
      {/* Header */}
      <div
        className="glass-card"
        style={{
          padding: '1.25rem 1.5rem',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          flexWrap: 'wrap',
          gap: '1rem'
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.9rem' }}>
          <div style={{
            width: '44px',
            height: '44px',
            borderRadius: '10px',
            backgroundColor: 'rgba(56, 189, 248, 0.14)',
            border: '1px solid rgba(56, 189, 248, 0.3)',
            color: '#38bdf8',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            flexShrink: 0
          }}>
            <Folder size={22} />
          </div>
          <div>
            <h1 style={{ fontSize: '1.35rem', fontWeight: 800, color: '#f8fafc', margin: 0 }}>
              Enterprise Document Vault
            </h1>
            <p style={{ fontSize: '0.84rem', color: 'var(--text-muted)', margin: '0.2rem 0 0' }}>
              Project artifacts, architecture specs, and versioned deliverables ({stats.totalFiles ?? documents.length} indexed)
            </p>
          </div>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem' }}>
          <button
            onClick={fetchDocuments}
            className="btn btn-secondary"
            style={{ padding: '0.55rem 0.75rem' }}
            title="Refresh Documents"
          >
            <RefreshCw size={15} className={loading ? 'animate-spin' : ''} />
          </button>
          <button
            onClick={() => setShowUploadModal(true)}
            className="btn btn-primary"
            style={{ padding: '0.55rem 1rem', gap: '0.45rem' }}
          >
            <Upload size={15} />
            <span>Upload Artifact</span>
          </button>
        </div>
      </div>

      {/* Categories Filter Pills */}
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem' }}>
        {CATEGORIES.map((cat) => {
          const active = selectedCategory === cat;
          return (
            <button
              key={cat}
              onClick={() => setSelectedCategory(cat)}
              className={`btn ${active ? 'btn-primary' : 'btn-secondary'}`}
              style={{
                fontSize: '0.75rem',
                fontWeight: 700,
                padding: '0.4rem 0.85rem',
                letterSpacing: '0.04em'
              }}
            >
              {cat}
            </button>
          );
        })}
      </div>

      {/* Documents Grid */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(290px, 1fr))', gap: '1rem' }}>
        {documents.map((doc) => (
          <div
            key={doc.id}
            className="glass-card"
            style={{
              padding: '1.15rem',
              display: 'flex',
              flexDirection: 'column',
              justifyContent: 'space-between',
              gap: '0.85rem'
            }}
          >
            <div style={{ display: 'flex', alignItems: 'flex-start', gap: '0.75rem' }}>
              <div style={{
                padding: '0.65rem',
                borderRadius: '10px',
                backgroundColor: 'rgba(56, 189, 248, 0.1)',
                border: '1px solid rgba(56, 189, 248, 0.2)',
                color: '#38bdf8',
                flexShrink: 0
              }}>
                <FileText size={20} />
              </div>
              <div style={{ minWidth: 0 }}>
                <h3 style={{
                  fontWeight: 700,
                  color: '#f8fafc',
                  fontSize: '0.9rem',
                  margin: 0,
                  overflow: 'hidden',
                  textOverflow: 'ellipsis',
                  whiteSpace: 'nowrap'
                }}>
                  {doc.fileName}
                </h3>
                <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', display: 'flex', alignItems: 'center', gap: '0.4rem', marginTop: '0.25rem' }}>
                  <span>{doc.fileSize}</span>
                  <span>•</span>
                  <span style={{ fontFamily: 'var(--font-mono)', color: '#38bdf8' }}>{doc.version}</span>
                </div>
              </div>
            </div>

            <div style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              fontSize: '0.75rem',
              paddingTop: '0.65rem',
              borderTop: '1px solid var(--border-subtle)'
            }}>
              <span style={{
                padding: '0.2rem 0.6rem',
                borderRadius: '9999px',
                backgroundColor: 'var(--bg-surface)',
                border: '1px solid var(--border-color)',
                color: '#e2e8f0',
                fontWeight: 600
              }}>
                {doc.category}
              </span>
              <span style={{ color: 'var(--text-muted)' }}>By {doc.uploadedBy}</span>
            </div>

            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'flex-end', gap: '0.5rem' }}>
              <button
                onClick={() => handleDownloadManifest(doc)}
                className="btn btn-secondary"
                style={{ padding: '0.35rem 0.7rem', fontSize: '0.75rem', color: '#38bdf8', gap: '0.35rem' }}
              >
                <Download size={13} />
                <span>Export Record</span>
              </button>
              <button
                onClick={() => handleDelete(doc.id)}
                className="btn btn-secondary"
                style={{
                  padding: '0.35rem 0.5rem',
                  backgroundColor: 'rgba(239, 68, 68, 0.12)',
                  borderColor: 'rgba(239, 68, 68, 0.3)',
                  color: '#f87171'
                }}
                title="Delete document"
              >
                <Trash2 size={14} />
              </button>
            </div>
          </div>
        ))}

        {documents.length === 0 && (
          <div
            className="glass-card"
            style={{ gridColumn: '1 / -1', padding: '3rem 1rem', textAlign: 'center', color: 'var(--text-dim)', fontSize: '0.9rem' }}
          >
            No documents found in category &quot;{selectedCategory}&quot;. Click &quot;Upload Artifact&quot; to store metadata in the database.
          </div>
        )}
      </div>

      {/* Upload Modal */}
      {showUploadModal && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            zIndex: 120,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            backgroundColor: 'rgba(5, 8, 16, 0.75)',
            backdropFilter: 'blur(6px)',
            padding: '1rem'
          }}
          onClick={() => setShowUploadModal(false)}
        >
          <div
            className="glass-card"
            onClick={(e) => e.stopPropagation()}
            style={{ width: '100%', maxWidth: '440px', padding: '1.5rem', display: 'flex', flexDirection: 'column', gap: '1rem' }}
          >
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', borderBottom: '1px solid var(--border-color)', paddingBottom: '0.75rem' }}>
              <h3 style={{ fontSize: '1.05rem', fontWeight: 700, color: '#f8fafc', margin: 0 }}>Upload Document Artifact</h3>
              <button onClick={() => setShowUploadModal(false)} className="btn btn-ghost" style={{ padding: '0.25rem 0.5rem' }}>✕</button>
            </div>
            <form onSubmit={handleUpload} style={{ display: 'flex', flexDirection: 'column', gap: '0.85rem' }}>
              <div>
                <label style={{ display: 'block', fontSize: '0.75rem', color: 'var(--text-muted)', marginBottom: '0.3rem' }}>Document / File Name</label>
                <input
                  type="text"
                  required
                  className="form-input"
                  value={newDoc.fileName}
                  onChange={(e) => setNewDoc({ ...newDoc, fileName: e.target.value })}
                  placeholder="e.g. System_Design_Architecture_v2.pdf"
                />
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '0.75rem', color: 'var(--text-muted)', marginBottom: '0.3rem' }}>Category</label>
                  <select
                    className="form-input"
                    value={newDoc.category}
                    onChange={(e) => setNewDoc({ ...newDoc, category: e.target.value })}
                  >
                    <option value="ARCHITECTURE">Architecture</option>
                    <option value="SPECIFICATION">Technical Spec</option>
                    <option value="CONTRACT">Contract &amp; Legal</option>
                    <option value="REPORT">Report &amp; Analytics</option>
                    <option value="DESIGN">Design Asset</option>
                  </select>
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '0.75rem', color: 'var(--text-muted)', marginBottom: '0.3rem' }}>Version Tag</label>
                  <input
                    type="text"
                    required
                    className="form-input"
                    value={newDoc.version}
                    onChange={(e) => setNewDoc({ ...newDoc, version: e.target.value })}
                    placeholder="v2.1"
                  />
                </div>
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '0.75rem', color: 'var(--text-muted)', marginBottom: '0.3rem' }}>Format Type</label>
                  <select
                    className="form-input"
                    value={newDoc.fileType}
                    onChange={(e) => setNewDoc({ ...newDoc, fileType: e.target.value })}
                  >
                    <option value="PDF">PDF Document</option>
                    <option value="DOCX">Word DOCX</option>
                    <option value="XLSX">Excel Spreadsheet</option>
                    <option value="ZIP">Archive (ZIP)</option>
                  </select>
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '0.75rem', color: 'var(--text-muted)', marginBottom: '0.3rem' }}>File Size</label>
                  <input
                    type="text"
                    required
                    className="form-input"
                    value={newDoc.fileSize}
                    onChange={(e) => setNewDoc({ ...newDoc, fileSize: e.target.value })}
                  />
                </div>
              </div>
              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.5rem', paddingTop: '0.75rem', borderTop: '1px solid var(--border-color)' }}>
                <button type="button" onClick={() => setShowUploadModal(false)} className="btn btn-secondary">Cancel</button>
                <button type="submit" className="btn btn-primary">Store in Vault</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
