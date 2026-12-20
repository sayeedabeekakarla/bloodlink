import { useState, type FormEvent } from 'react';
import { Download, FileText, X } from 'lucide-react';
import type { ReportCategory } from '../types/bloodlink';

interface SupportModalProps {
  open: boolean;
  onClose: () => void;
  onSubmitReport: (payload: {
    category: ReportCategory;
    subject: string;
    description: string;
  }) => Promise<void>;
}

export function SupportModal({ open, onClose, onSubmitReport }: SupportModalProps) {
  const [category, setCategory] = useState<ReportCategory>('feedback');
  const [subject, setSubject] = useState('');
  const [description, setDescription] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [done, setDone] = useState(false);
  const [error, setError] = useState('');

  if (!open) return null;

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    if (subject.trim().length < 3 || description.trim().length < 8) {
      setError('Please enter a subject and at least 8 characters of detail.');
      return;
    }
    setSubmitting(true);
    try {
      await onSubmitReport({ category, subject: subject.trim(), description: description.trim() });
      setDone(true);
      setSubject('');
      setDescription('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to submit ticket.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 backdrop-blur-xs p-4">
      <div className="w-full max-w-lg rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 shadow-xl">
        <div className="flex items-center justify-between gap-4 border-b border-slate-200 dark:border-slate-800 pb-4">
          <h2 className="font-display text-lg font-bold text-[#263238] dark:text-slate-100">
            Support, Feedback & Reports
          </h2>
          <button
            type="button"
            onClick={() => {
              setDone(false);
              onClose();
            }}
            className="rounded-lg p-2 text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
            aria-label="Close"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="mt-5 space-y-5">
          {done ? (
            <div className="rounded-xl border border-emerald-200 dark:border-emerald-900 bg-emerald-50 dark:bg-emerald-950/30 p-4 text-sm text-emerald-800 dark:text-emerald-300">
              Your report has been logged securely and routed to the BloodLink administrator queue.
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">Category</label>
                <select
                  value={category}
                  onChange={(e) => setCategory(e.target.value as ReportCategory)}
                  className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-3.5 py-2.5 text-sm focus:border-[#C62828] focus:outline-none"
                >
                  <option value="feedback">General Feedback</option>
                  <option value="support">Support Request</option>
                  <option value="complaint">Service Complaint</option>
                  <option value="suspicious_account">Report Suspicious Account</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">Subject</label>
                <input
                  type="text"
                  required
                  value={subject}
                  onChange={(e) => setSubject(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-3.5 py-2.5 text-sm focus:border-[#C62828] focus:outline-none"
                  placeholder="Short summary"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">Details</label>
                <textarea
                  rows={4}
                  required
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-3.5 py-2.5 text-sm focus:border-[#C62828] focus:outline-none"
                  placeholder="Describe your feedback, issue, or complaint..."
                />
              </div>
              {error && (
                <p className="text-xs text-red-700 dark:text-red-400 bg-red-50 dark:bg-red-950/40 rounded-xl px-3 py-2">
                  {error}
                </p>
              )}
              <button
                type="submit"
                disabled={submitting}
                className="w-full rounded-xl bg-[#C62828] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#A71E1E] disabled:opacity-60 cursor-pointer"
              >
                {submitting ? 'Submitting...' : 'Submit Ticket'}
              </button>
            </form>
          )}

          <div className="border-t border-slate-200 dark:border-slate-800 pt-4">
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-2 text-xs text-slate-600 dark:text-slate-400">
                <FileText className="h-4 w-4 shrink-0" />
                <span>API Docs, MongoDB Schemas & Android Build Pack</span>
              </div>
              <a
                href="/api/export/blueprints"
                download="bloodlink-project-blueprints.json"
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 dark:border-slate-700 px-3 py-1.5 text-xs font-semibold text-[#263238] dark:text-slate-100 hover:border-[#C62828] transition-colors whitespace-nowrap shrink-0"
              >
                <Download className="h-3.5 w-3.5" />
                Download JSON
              </a>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
