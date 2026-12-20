import { useEffect, useRef, useState } from 'react';
import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  serverTimestamp,
  updateDoc,
} from 'firebase/firestore';
import {
  AlertCircle,
  ArrowDown,
  ArrowUp,
  CheckCircle2,
  Link2,
  Loader2,
  RefreshCw,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import {
  db,
  deleteStorageFile,
  formatFriendlyError,
  handleFirestoreError,
  OperationType,
  uploadFileWithProgress,
} from '../lib/firebase';
import { inspectExternalMediaLink } from '../lib/api';
import { loadMediaOrder, saveMediaOrder, sortMediaByOrder } from '../lib/localPreferences';
import { getProviderLabel, parseMediaUrlClient } from '../lib/mediaParser';
import { compressImageFile } from '../lib/sharing';
import type { Competition, InspectedMediaResult, MediaItem, MediaKind } from '../types';
import { ConfirmDialog } from './ConfirmDialog';
import { MediaEmbedCard } from './MediaEmbedCard';

interface QueuedFile {
  id: string;
  file: File;
  previewUrl: string;
  title: string;
  kind: 'image' | 'video';
}

interface DualMediaUploaderProps {
  ownerId: string;
  businessId: string;
  competitions: Competition[];
  items: MediaItem[];
  onChanged: () => void;
  defaultMediaKind?: MediaKind;
  onQuickUrlSelected?: (url: string) => void;
}

export function DualMediaUploader({
  ownerId,
  businessId,
  competitions,
  items,
  onChanged,
  defaultMediaKind = 'image',
  onQuickUrlSelected,
}: DualMediaUploaderProps) {
  // ---- OPTION A: MULTI-FILE DIRECT UPLOAD WITH CLIENT COMPRESSION ----
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [uploadCaption, setUploadCaption] = useState('');
  const [uploadKind, setUploadKind] = useState<MediaKind>(defaultMediaKind);
  const [uploadCompId, setUploadCompId] = useState('');
  const [queue, setQueue] = useState<QueuedFile[]>([]);
  const [progress, setProgress] = useState(0);
  const [activeFileLabel, setActiveFileLabel] = useState('');
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState('');
  const [uploadSuccess, setUploadSuccess] = useState('');
  const [replacingId, setReplacingId] = useState<string | null>(null);
  const [replaceTitle, setReplaceTitle] = useState('');

  // ---- OPTION B: EXTERNAL LINK ----
  const [linkUrl, setLinkUrl] = useState('');
  const [linkTitle, setLinkTitle] = useState('');
  const [linkCaption, setLinkCaption] = useState('');
  const [linkCompId, setLinkCompId] = useState('');
  const [inspected, setInspected] = useState<InspectedMediaResult | null>(null);
  const [inspecting, setInspecting] = useState(false);
  const [savingLink, setSavingLink] = useState(false);
  const [linkError, setLinkError] = useState('');
  const [linkSuccess, setLinkSuccess] = useState('');
  const [editingLinkItem, setEditingLinkItem] = useState<MediaItem | null>(null);

  // ---- ORDERING & DELETE CONFIRMATION ----
  const [orderedIds, setOrderedIds] = useState<string[]>([]);
  const [pendingDelete, setPendingDelete] = useState<MediaItem | null>(null);

  useEffect(() => {
    setOrderedIds(loadMediaOrder(businessId));
  }, [businessId]);

  const orderedItems = sortMediaByOrder(items, orderedIds);

  useEffect(() => {
    return () => {
      queue.forEach((q) => URL.revokeObjectURL(q.previewUrl));
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleFilesPick = (fileList: FileList | null) => {
    setUploadError('');
    setUploadSuccess('');
    if (!fileList || fileList.length === 0) return;

    const incoming = Array.from(fileList);
    const maxBatch = replacingId ? 1 : 8;
    const accepted: QueuedFile[] = [];
    const rejectedNotes: string[] = [];

    for (const file of incoming.slice(0, maxBatch)) {
      if (!file.type.startsWith('image/') && !file.type.startsWith('video/')) {
        rejectedNotes.push(`${file.name}: unsupported format`);
        continue;
      }
      if (file.size > 25 * 1024 * 1024) {
        rejectedNotes.push(`${file.name}: exceeds 25 MB`);
        continue;
      }
      const cleanName = file.name.replace(/\.[^.]+$/, '').replace(/[_-]+/g, ' ').slice(0, 80) || 'Uploaded Media';
      accepted.push({
        id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
        file,
        previewUrl: URL.createObjectURL(file),
        title: replacingId ? replaceTitle || cleanName : cleanName,
        kind: file.type.startsWith('video/') ? 'video' : 'image',
      });
    }

    if (rejectedNotes.length > 0) {
      setUploadError(rejectedNotes.join(' · ') + '. Use Option B for large or external media.');
    }

    if (accepted.length > 0) {
      if (replacingId) {
        queue.forEach((q) => URL.revokeObjectURL(q.previewUrl));
        setQueue(accepted);
      } else {
        setQueue((prev) => [...prev, ...accepted].slice(0, 8));
      }
      if (accepted[0].kind === 'video') setUploadKind('video');
    }

    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const removeFromQueue = (id: string) => {
    setQueue((prev) => {
      const target = prev.find((q) => q.id === id);
      if (target) URL.revokeObjectURL(target.previewUrl);
      return prev.filter((q) => q.id !== id);
    });
  };

  const updateQueueTitle = (id: string, title: string) => {
    setQueue((prev) => prev.map((q) => (q.id === id ? { ...q, title } : q)));
  };

  const handleDirectUpload = async () => {
    if (queue.length === 0) {
      setUploadError('Select one or more photos or videos to upload.');
      return;
    }
    setUploadError('');
    setUploadSuccess('');
    setUploading(true);
    setProgress(2);

    let successCount = 0;
    let firstUploadedUrl = '';

    try {
      for (let i = 0; i < queue.length; i++) {
        const entry = queue[i];
        const labelPrefix = `${i + 1}/${queue.length}`;
        setActiveFileLabel(labelPrefix);

        // Client-side compression keeps mobile uploads fast and crisp
        const fileToUpload =
          entry.kind === 'image' ? await compressImageFile(entry.file) : entry.file;
        const safeFileName = fileToUpload.name.replace(/[^a-zA-Z0-9._-]/g, '_').slice(0, 60);
        const dest = `public/${ownerId}/${Date.now()}_${i}_${safeFileName}`;

        const { promise } = uploadFileWithProgress(fileToUpload, dest, (pct) => {
          const overall = Math.round(((i + pct / 100) / queue.length) * 100);
          setProgress(overall);
        });
        const uploaded = await promise;
        if (!firstUploadedUrl) firstUploadedUrl = uploaded.url;

        const effectiveKind: MediaKind =
          entry.kind === 'video'
            ? 'video'
            : uploadKind === 'logo' || uploadKind === 'profile'
              ? uploadKind
              : 'image';

        const cleanTitle = (entry.title.trim() || 'Uploaded Media').slice(0, 160);

        if (replacingId && i === 0) {
          await updateDoc(doc(db, 'mediaItems', replacingId), {
            competitionId: uploadCompId,
            title: cleanTitle,
            caption: uploadCaption.trim().slice(0, 500),
            sourceType: 'direct_upload',
            mediaKind: effectiveKind,
            provider: 'firebase_storage',
            url: uploaded.url,
            embedUrl: uploaded.url,
            storagePath: uploaded.storagePath,
            isEmbeddable: true,
            status: 'pending',
            updatedAt: serverTimestamp(),
          }).catch((err) => handleFirestoreError(err, OperationType.UPDATE, `mediaItems/${replacingId}`));
          setReplacingId(null);
          setReplaceTitle('');
        } else {
          await addDoc(collection(db, 'mediaItems'), {
            ownerId,
            businessId,
            competitionId: uploadCompId,
            title: cleanTitle,
            caption: uploadCaption.trim().slice(0, 500),
            sourceType: 'direct_upload',
            mediaKind: effectiveKind,
            provider: 'firebase_storage',
            url: uploaded.url,
            embedUrl: uploaded.url,
            storagePath: uploaded.storagePath,
            isEmbeddable: true,
            isFeaturedAd: false,
            status: 'pending',
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          }).catch((err) => handleFirestoreError(err, OperationType.CREATE, 'mediaItems'));
        }
        successCount += 1;
      }

      if (firstUploadedUrl) onQuickUrlSelected?.(firstUploadedUrl);
      queue.forEach((q) => URL.revokeObjectURL(q.previewUrl));
      setQueue([]);
      setUploadCaption('');
      setProgress(0);
      setActiveFileLabel('');
      setUploadSuccess(
        replacingId
          ? 'Media replaced and submitted for approval.'
          : successCount === 1
            ? 'Uploaded to Firebase Storage and saved for admin review.'
            : `${successCount} files uploaded and saved for admin review.`,
      );
      onChanged();
    } catch (err) {
      setUploadError(formatFriendlyError(err));
      setProgress(0);
      setActiveFileLabel('');
    } finally {
      setUploading(false);
    }
  };

  const handlePreviewLink = async () => {
    setLinkError('');
    setLinkSuccess('');
    if (!linkUrl.trim()) {
      setLinkError('Paste a YouTube, TikTok, WhatsApp, or direct media URL first.');
      return;
    }
    setInspecting(true);
    try {
      const serverResult = await inspectExternalMediaLink(linkUrl.trim());
      setInspected(serverResult);
      if (!linkTitle.trim()) {
        setLinkTitle(`${getProviderLabel(serverResult.provider)} Media Preview`);
      }
    } catch {
      const clientFallback = parseMediaUrlClient(linkUrl.trim());
      if (!clientFallback.valid) {
        setInspected(null);
        setLinkError(clientFallback.error || 'Could not parse this media link.');
      } else {
        setInspected(clientFallback);
        if (!linkTitle.trim()) {
          setLinkTitle(`${getProviderLabel(clientFallback.provider)} Media Preview`);
        }
      }
    } finally {
      setInspecting(false);
    }
  };

  const handleSaveLink = async () => {
    setLinkError('');
    setLinkSuccess('');
    const result = inspected || parseMediaUrlClient(linkUrl.trim());
    if (!result.valid) {
      setLinkError(result.error || 'Preview a valid media link before saving.');
      return;
    }
    const cleanTitle = linkTitle.trim() || `${getProviderLabel(result.provider)} Media`;
    setSavingLink(true);
    try {
      if (editingLinkItem) {
        await updateDoc(doc(db, 'mediaItems', editingLinkItem.id), {
          competitionId: linkCompId,
          title: cleanTitle.slice(0, 160),
          caption: linkCaption.trim().slice(0, 500),
          sourceType: 'external_link',
          mediaKind: result.mediaKind,
          provider: result.provider,
          url: result.url,
          embedUrl: result.embedUrl || '',
          storagePath: '',
          isEmbeddable: result.isEmbeddable,
          status: 'pending',
          updatedAt: serverTimestamp(),
        }).catch((err) => handleFirestoreError(err, OperationType.UPDATE, `mediaItems/${editingLinkItem.id}`));
        setLinkSuccess('External link updated and queued for verification.');
        setEditingLinkItem(null);
      } else {
        await addDoc(collection(db, 'mediaItems'), {
          ownerId,
          businessId,
          competitionId: linkCompId,
          title: cleanTitle.slice(0, 160),
          caption: linkCaption.trim().slice(0, 500),
          sourceType: 'external_link',
          mediaKind: result.mediaKind,
          provider: result.provider,
          url: result.url,
          embedUrl: result.embedUrl || '',
          storagePath: '',
          isEmbeddable: result.isEmbeddable,
          isFeaturedAd: false,
          status: 'pending',
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        }).catch((err) => handleFirestoreError(err, OperationType.CREATE, 'mediaItems'));
        setLinkSuccess('External media link saved and works independently of Firebase Storage.');
      }
      if (result.mediaKind === 'image') onQuickUrlSelected?.(result.url);
      setLinkUrl('');
      setLinkTitle('');
      setLinkCaption('');
      setInspected(null);
      onChanged();
    } catch (err) {
      setLinkError(formatFriendlyError(err));
    } finally {
      setSavingLink(false);
    }
  };

  const confirmDeleteItem = async () => {
    if (!pendingDelete) return;
    const target = pendingDelete;
    setPendingDelete(null);
    try {
      if (target.storagePath) await deleteStorageFile(target.storagePath);
      await deleteDoc(doc(db, 'mediaItems', target.id));
      const nextOrder = orderedIds.filter((id) => id !== target.id);
      setOrderedIds(nextOrder);
      saveMediaOrder(businessId, nextOrder);
      onChanged();
    } catch (err) {
      setLinkError(formatFriendlyError(err));
    }
  };

  const moveItem = (index: number, direction: -1 | 1) => {
    const targetIndex = index + direction;
    if (targetIndex < 0 || targetIndex >= orderedItems.length) return;
    const currentOrder = orderedItems.map((i) => i.id);
    const [moved] = currentOrder.splice(index, 1);
    currentOrder.splice(targetIndex, 0, moved);
    setOrderedIds(currentOrder);
    saveMediaOrder(businessId, currentOrder);
  };

  const startReplace = (item: MediaItem) => {
    if (item.sourceType === 'external_link') {
      setEditingLinkItem(item);
      setLinkUrl(item.url);
      setLinkTitle(item.title);
      setLinkCaption(item.caption || '');
      setLinkCompId(item.competitionId || '');
      setInspected(parseMediaUrlClient(item.url));
      setLinkSuccess('');
      setLinkError('');
      document.getElementById('external-link-section')?.scrollIntoView({ behavior: 'smooth' });
    } else {
      setReplacingId(item.id);
      setReplaceTitle(item.title);
      setUploadCaption(item.caption || '');
      setUploadKind(item.mediaKind);
      setUploadCompId(item.competitionId || '');
      setUploadError('');
      setUploadSuccess('');
      document.getElementById('direct-upload-section')?.scrollIntoView({ behavior: 'smooth' });
    }
  };

  return (
    <div className="space-y-8">
      <div className="grid grid-cols-1 xl:grid-cols-2 gap-6 items-stretch">
        {/* OPTION A: MULTI-FILE DIRECT UPLOAD */}
        <section
          id="direct-upload-section"
          className="bg-white border border-[#E5E8EE] rounded-2xl shadow-[0_4px_20px_rgba(23,32,46,0.03)] p-5 sm:p-6 flex flex-col gap-4"
        >
          <div className="border-b border-[#E5E8EE] pb-4">
            <p className="text-xs font-medium text-[#647082] mb-1">Option A · Multi-Photo & Video</p>
            <h3 className="font-display text-xl font-semibold text-[#17202E] tracking-tight">
              {replacingId ? 'Replace Direct Upload' : 'Direct File Upload'}
            </h3>
            <p className="text-sm text-[#647082] mt-1">
              Upload multiple product photos, videos, profile pictures, or business logos. Images are optimized automatically for fast mobile loading.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-[#17202E] mb-1">Media Category</label>
              <select
                value={uploadKind}
                onChange={(e) => setUploadKind(e.target.value as MediaKind)}
                className="w-full min-h-[44px] px-3.5 py-2 bg-[#F5F6F8] border border-[#D5DAE3] rounded-xl text-sm"
              >
                <option value="image">Product / Car / Prize Photo</option>
                <option value="video">Product / Promo Video</option>
                <option value="logo">Business Logo</option>
                <option value="profile">Business Profile Picture</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-[#17202E] mb-1">Link to Competition (Optional)</label>
              <select
                value={uploadCompId}
                onChange={(e) => setUploadCompId(e.target.value)}
                className="w-full min-h-[44px] px-3.5 py-2 bg-[#F5F6F8] border border-[#D5DAE3] rounded-xl text-sm"
              >
                <option value="">General business media</option>
                {competitions.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.title}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-[#17202E] mb-1">Caption (Optional)</label>
            <input
              type="text"
              value={uploadCaption}
              onChange={(e) => setUploadCaption(e.target.value)}
              placeholder="Short description shown in gallery"
              className="w-full min-h-[44px] px-3.5 py-2 bg-[#F5F6F8] border border-[#D5DAE3] rounded-xl text-sm"
            />
          </div>

          <div className="border border-dashed border-[#CBD2DC] bg-[#F5F6F8] hover:border-[#1F4E79]/60 transition-colors rounded-2xl p-6 text-center">
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*,video/*"
              multiple={!replacingId}
              onChange={(e) => handleFilesPick(e.target.files)}
              className="sr-only"
              id="direct-media-file"
            />
            <label
              htmlFor="direct-media-file"
              className="cursor-pointer inline-flex flex-col items-center gap-2 text-sm text-[#17202E] min-h-[44px]"
            >
              <Upload className="w-6 h-6 text-[#1F4E79]" strokeWidth={1.6} />
              <span className="font-medium">
                {replacingId
                  ? 'Choose replacement photo or video'
                  : 'Tap to choose photos or videos (up to 8 files)'}
              </span>
              <span className="text-xs text-[#647082]">JPG, PNG, WebP, MP4, WebM, MOV · Max 25 MB each</span>
            </label>
          </div>

          {/* Multi-file preview queue */}
          {queue.length > 0 && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {queue.map((q) => (
                <div
                  key={q.id}
                  className="bg-[#F5F6F8] border border-[#E5E8EE] rounded-xl overflow-hidden flex flex-col"
                >
                  <div className="relative aspect-[16/10] bg-[#17202E]">
                    {q.kind === 'video' ? (
                      <video src={q.previewUrl} controls preload="metadata" className="w-full h-full object-contain" />
                    ) : (
                      <img src={q.previewUrl} alt={q.title} className="w-full h-full object-cover" />
                    )}
                    <button
                      type="button"
                      onClick={() => removeFromQueue(q.id)}
                      aria-label="Remove from queue"
                      className="absolute top-2 right-2 w-8 h-8 rounded-lg bg-[#17202E]/75 hover:bg-[#17202E] text-white flex items-center justify-center transition-colors"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>
                  <div className="p-2.5">
                    <input
                      type="text"
                      value={q.title}
                      onChange={(e) => updateQueueTitle(q.id, e.target.value)}
                      placeholder="Title"
                      className="w-full px-2.5 py-1.5 bg-white border border-[#D5DAE3] rounded-lg text-xs"
                    />
                  </div>
                </div>
              ))}
            </div>
          )}

          {uploading && (
            <div className="space-y-1.5">
              <div className="flex justify-between text-xs text-[#647082] tabular-nums">
                <span>
                  Uploading to Firebase Storage{activeFileLabel ? ` (${activeFileLabel})` : ''}...
                </span>
                <span>{progress}%</span>
              </div>
              <div className="w-full h-2 bg-[#E5E8EE] rounded-full overflow-hidden">
                <div
                  className="h-full bg-[#1F4E79] transition-all duration-150"
                  style={{ width: `${progress}%` }}
                />
              </div>
            </div>
          )}

          {uploadError && (
            <div className="p-3 bg-[#FEF2F2] border border-[#FECACA] rounded-xl text-xs text-[#991B1B] space-y-2">
              <div className="flex items-start gap-2">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{uploadError}</span>
              </div>
              <div className="flex flex-wrap gap-2">
                {queue.length > 0 && (
                  <button
                    type="button"
                    onClick={handleDirectUpload}
                    className="inline-flex items-center gap-1 px-3 py-1.5 bg-white border border-[#FCA5A5] text-[#991B1B] rounded-lg text-xs font-medium"
                  >
                    <RefreshCw className="w-3 h-3" /> Retry Upload
                  </button>
                )}
                <a
                  href="#external-link-section"
                  className="inline-flex items-center gap-1 px-3 py-1.5 bg-[#17202E] text-white rounded-lg text-xs font-medium"
                >
                  Use Link Option Instead
                </a>
              </div>
            </div>
          )}

          {uploadSuccess && (
            <div className="p-3 bg-[#F0F5F2] border border-[#CDE0D5] rounded-xl text-xs text-[#1D6F52] flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 shrink-0" />
              <span>{uploadSuccess}</span>
            </div>
          )}

          <div className="flex gap-2 mt-auto pt-2">
            <button
              type="button"
              disabled={uploading || queue.length === 0}
              onClick={handleDirectUpload}
              className="flex-1 min-h-[46px] px-4 py-2.5 bg-[#1F4E79] hover:bg-[#173B5C] text-white text-sm font-medium rounded-xl disabled:opacity-50 transition-colors inline-flex items-center justify-center gap-2"
            >
              {uploading && <Loader2 className="w-4 h-4 animate-spin" />}
              {replacingId
                ? 'Save Replacement Upload'
                : queue.length > 1
                  ? `Upload ${queue.length} Files`
                  : 'Upload to Storage'}
            </button>
            {replacingId && (
              <button
                type="button"
                onClick={() => {
                  setReplacingId(null);
                  setReplaceTitle('');
                  queue.forEach((q) => URL.revokeObjectURL(q.previewUrl));
                  setQueue([]);
                }}
                className="min-h-[46px] px-4 py-2.5 border border-[#D5DAE3] text-sm font-medium rounded-xl hover:bg-[#F5F6F8]"
              >
                Cancel
              </button>
            )}
          </div>
        </section>

        {/* OPTION B: EXTERNAL LINKS (ALWAYS AVAILABLE) */}
        <section
          id="external-link-section"
          className="bg-white border border-[#1F4E79]/40 rounded-2xl shadow-[0_4px_20px_rgba(31,78,121,0.06)] p-5 sm:p-6 flex flex-col gap-4"
        >
          <div className="border-b border-[#E5E8EE] pb-4">
            <p className="text-xs font-medium text-[#1F4E79] mb-1">Option B · Always Available</p>
            <h3 className="font-display text-xl font-semibold text-[#17202E] tracking-tight">
              Add Photo or Video Using Link
            </h3>
            <p className="text-sm text-[#647082] mt-1">
              Paste links from YouTube, TikTok, WhatsApp, Vimeo, or supported image and video hosting services. Works even if cloud storage is temporarily unavailable.
            </p>
          </div>

          <div>
            <label className="block text-xs font-medium text-[#17202E] mb-1">Paste Media Link</label>
            <div className="flex flex-col sm:flex-row gap-2">
              <div className="relative flex-1">
                <Link2 className="w-4 h-4 text-[#647082] absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="url"
                  value={linkUrl}
                  onChange={(e) => {
                    setLinkUrl(e.target.value);
                    setLinkError('');
                  }}
                  placeholder="https://www.youtube.com/watch?v=... or TikTok / WhatsApp / image URL"
                  className="w-full min-h-[44px] pl-9 pr-3 py-2 bg-[#F5F6F8] border border-[#D5DAE3] rounded-xl text-sm"
                />
              </div>
              <button
                type="button"
                disabled={inspecting || !linkUrl.trim()}
                onClick={handlePreviewLink}
                className="min-h-[44px] px-4 py-2 bg-[#17202E] hover:bg-[#253247] text-white text-sm font-medium rounded-xl disabled:opacity-50 transition-colors whitespace-nowrap shrink-0 inline-flex items-center justify-center gap-1.5"
              >
                {inspecting && <Loader2 className="w-4 h-4 animate-spin" />}
                Preview
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-[#17202E] mb-1">Title</label>
              <input
                type="text"
                value={linkTitle}
                onChange={(e) => setLinkTitle(e.target.value)}
                placeholder="e.g. Walkaround Video Tour"
                className="w-full min-h-[44px] px-3.5 py-2 bg-[#F5F6F8] border border-[#D5DAE3] rounded-xl text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#17202E] mb-1">Link to Competition</label>
              <select
                value={linkCompId}
                onChange={(e) => setLinkCompId(e.target.value)}
                className="w-full min-h-[44px] px-3.5 py-2 bg-[#F5F6F8] border border-[#D5DAE3] rounded-xl text-sm"
              >
                <option value="">General business media</option>
                {competitions.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.title}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-[#17202E] mb-1">Caption (Optional)</label>
            <input
              type="text"
              value={linkCaption}
              onChange={(e) => setLinkCaption(e.target.value)}
              placeholder="Context for customers viewing this link"
              className="w-full min-h-[44px] px-3.5 py-2 bg-[#F5F6F8] border border-[#D5DAE3] rounded-xl text-sm"
            />
          </div>

          {inspected && (
            <div className="space-y-2">
              <div className="text-xs text-[#647082] flex flex-wrap items-center gap-x-2 gap-y-1">
                <span className="font-medium text-[#17202E]">
                  Detected Provider: {getProviderLabel(inspected.provider)}
                </span>
                <span aria-hidden="true">·</span>
                <span>{inspected.isEmbeddable ? 'Embed supported' : 'Opens externally'}</span>
                {inspected.reachable === false && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span className="text-[#B91C1C]">Warning: host returned error on check</span>
                  </>
                )}
              </div>
              <p className="text-xs text-[#647082] leading-relaxed">{inspected.note}</p>
              <MediaEmbedCard
                title={linkTitle || 'Live Preview'}
                provider={inspected.provider}
                mediaKind={inspected.mediaKind}
                url={inspected.url}
                embedUrl={inspected.embedUrl}
                isEmbeddable={inspected.isEmbeddable}
              />
            </div>
          )}

          {linkError && (
            <div className="p-3 bg-[#FEF2F2] border border-[#FECACA] rounded-xl text-xs text-[#991B1B] flex items-start gap-2">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{linkError}</span>
            </div>
          )}

          {linkSuccess && (
            <div className="p-3 bg-[#F0F5F2] border border-[#CDE0D5] rounded-xl text-xs text-[#1D6F52] flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 shrink-0" />
              <span>{linkSuccess}</span>
            </div>
          )}

          <div className="flex gap-2 mt-auto pt-2">
            <button
              type="button"
              disabled={savingLink || !linkUrl.trim()}
              onClick={handleSaveLink}
              className="flex-1 min-h-[46px] px-4 py-2.5 bg-[#1F4E79] hover:bg-[#173B5C] text-white text-sm font-medium rounded-xl disabled:opacity-50 transition-colors inline-flex items-center justify-center gap-2"
            >
              {savingLink && <Loader2 className="w-4 h-4 animate-spin" />}
              {editingLinkItem ? 'Replace Link' : 'Save Link'}
            </button>
            {editingLinkItem && (
              <button
                type="button"
                onClick={() => {
                  setEditingLinkItem(null);
                  setLinkUrl('');
                  setLinkTitle('');
                  setLinkCaption('');
                  setInspected(null);
                }}
                className="min-h-[46px] px-4 py-2.5 border border-[#D5DAE3] text-sm font-medium rounded-xl hover:bg-[#F5F6F8]"
              >
                Cancel
              </button>
            )}
          </div>
        </section>
      </div>

      {/* SAVED MEDIA GALLERY WITH REORDERING */}
      <div className="space-y-4">
        <div className="flex items-baseline justify-between border-b border-[#E5E8EE] pb-3">
          <div>
            <h3 className="font-display text-lg font-semibold text-[#17202E]">
              Your Uploaded Media & External Links
            </h3>
            {orderedItems.length > 1 && (
              <p className="text-xs text-[#647082] mt-0.5">
                Use the arrow buttons to reorder your gallery display sequence.
              </p>
            )}
          </div>
          <span className="text-xs text-[#647082] tabular-nums shrink-0">{orderedItems.length} items</span>
        </div>

        {orderedItems.length === 0 ? (
          <div className="p-10 bg-white border border-[#E5E8EE] rounded-2xl text-center">
            <p className="text-sm font-medium text-[#17202E] mb-1">No media items saved yet</p>
            <p className="text-xs text-[#647082]">
              Upload photos or videos directly above, or paste a YouTube, TikTok, WhatsApp, or hosted image link.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
            {orderedItems.map((item, idx) => (
              <MediaEmbedCard
                key={item.id}
                title={item.title}
                caption={item.caption}
                provider={item.provider}
                mediaKind={item.mediaKind}
                url={item.url}
                embedUrl={item.embedUrl}
                isEmbeddable={item.isEmbeddable}
                onAction={
                  <div className="space-y-2 text-xs">
                    <div className="flex items-center justify-between gap-2">
                      <span
                        className={`font-medium capitalize ${
                          item.status === 'approved'
                            ? 'text-[#1D6F52]'
                            : item.status === 'rejected'
                              ? 'text-[#B91C1C]'
                              : 'text-[#9A7B4F]'
                        }`}
                      >
                        {item.status === 'approved'
                          ? 'Approved'
                          : item.status === 'rejected'
                            ? 'Rejected'
                            : 'Pending Review'}
                      </span>
                      {orderedItems.length > 1 && (
                        <div className="inline-flex items-center gap-1">
                          <button
                            type="button"
                            disabled={idx === 0}
                            onClick={() => moveItem(idx, -1)}
                            aria-label="Move earlier"
                            className="w-8 h-8 rounded-lg border border-[#E5E8EE] bg-[#F5F6F8] hover:bg-white disabled:opacity-30 flex items-center justify-center transition-colors"
                          >
                            <ArrowUp className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            disabled={idx === orderedItems.length - 1}
                            onClick={() => moveItem(idx, 1)}
                            aria-label="Move later"
                            className="w-8 h-8 rounded-lg border border-[#E5E8EE] bg-[#F5F6F8] hover:bg-white disabled:opacity-30 flex items-center justify-center transition-colors"
                          >
                            <ArrowDown className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      )}
                    </div>
                    <div className="flex items-center justify-end gap-3 pt-1">
                      <button
                        type="button"
                        onClick={() => startReplace(item)}
                        className="text-[#17202E] hover:text-[#1F4E79] font-medium whitespace-nowrap"
                      >
                        {item.sourceType === 'external_link' ? 'Replace Link' : 'Replace'}
                      </button>
                      <button
                        type="button"
                        onClick={() => setPendingDelete(item)}
                        className="text-[#B91C1C] hover:underline font-medium inline-flex items-center gap-1 whitespace-nowrap"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        Delete
                      </button>
                    </div>
                  </div>
                }
              />
            ))}
          </div>
        )}
      </div>

      <ConfirmDialog
        open={Boolean(pendingDelete)}
        title="Delete Media Item"
        message={`Are you sure you want to remove "${pendingDelete?.title || ''}" from your gallery? This cannot be undone.`}
        confirmLabel="Delete"
        cancelLabel="Cancel"
        destructive
        onConfirm={confirmDeleteItem}
        onCancel={() => setPendingDelete(null)}
      />
    </div>
  );
}
