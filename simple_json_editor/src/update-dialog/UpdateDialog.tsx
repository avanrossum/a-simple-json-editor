import { useState, useEffect } from 'react';
import DOMPurify from 'dompurify';

// ── Types ──

type UpdateState = 'checking' | 'available' | 'downloading' | 'ready' | 'error' | 'up-to-date';

// ── Component ──

export default function UpdateDialog() {
  const [state, setState] = useState<UpdateState>('checking');
  const [version, setVersion] = useState('');
  const [releaseNotes, setReleaseNotes] = useState('');
  const [percent, setPercent] = useState(0);
  const [errorMessage, setErrorMessage] = useState('');

  // ── Event listeners ──
  useEffect(() => {
    window.electronAPI.onUpdateAvailable((info) => {
      setVersion(info.version);
      setReleaseNotes(info.releaseNotes || '');
      setState('available');
    });

    window.electronAPI.onUpdateProgress((progress) => {
      setPercent(progress.percent);
      setState('downloading');
    });

    window.electronAPI.onUpdateDownloaded(() => {
      setState('ready');
    });

    window.electronAPI.onUpdateError((error) => {
      setErrorMessage(error);
      setState('error');
    });
  }, []);

  // ── Sanitize release notes ──
  function getSanitizedNotes(): string {
    if (!releaseNotes) return '';
    return DOMPurify.sanitize(releaseNotes);
  }

  // ── Actions ──
  function handleDownload(): void {
    setState('downloading');
    setPercent(0);
    window.electronAPI.checkForUpdates();
  }

  function handleClose(): void {
    window.close();
  }

  // ── Render by state ──
  return (
    <div className="update-dialog">
      {state === 'checking' && (
        <>
          <div className="update-title">Checking for Updates</div>
          <div className="update-version">Looking for a newer version...</div>
          <div className="update-actions">
            <button className="btn btn-secondary" onClick={handleClose}>
              Cancel
            </button>
          </div>
        </>
      )}

      {state === 'available' && (
        <>
          <div className="update-title">Update Available</div>
          <div className="update-version">Version {version} is ready to download</div>
          {releaseNotes && (
            <div
              className="update-notes"
              dangerouslySetInnerHTML={{ __html: getSanitizedNotes() }}
            />
          )}
          <div className="update-actions">
            <button className="btn btn-ghost" onClick={handleClose}>
              Skip
            </button>
            <button className="btn btn-primary" onClick={handleDownload}>
              Download
            </button>
          </div>
        </>
      )}

      {state === 'downloading' && (
        <>
          <div className="update-title">Downloading Update</div>
          <div className="update-version">Version {version}</div>
          <div className="update-progress">
            <div className="update-progress-bar">
              <div
                className="update-progress-fill"
                style={{ width: `${percent}%` }}
              />
            </div>
            <div className="update-progress-text">{Math.round(percent)}%</div>
          </div>
        </>
      )}

      {state === 'ready' && (
        <>
          <div className="update-title">Update Downloaded</div>
          <div className="update-version">
            Version {version} is ready to install. The app will restart to apply the update.
          </div>
          <div className="update-actions">
            <button className="btn btn-secondary" onClick={handleClose}>
              Later
            </button>
            <button
              className="btn btn-primary"
              onClick={() => window.electronAPI.checkForUpdates()}
            >
              Restart &amp; Install
            </button>
          </div>
        </>
      )}

      {state === 'error' && (
        <>
          <div className="update-title">Update Error</div>
          <div className="update-version">{errorMessage || 'An unknown error occurred.'}</div>
          <div className="update-actions">
            <button className="btn btn-secondary" onClick={handleClose}>
              Close
            </button>
          </div>
        </>
      )}

      {state === 'up-to-date' && (
        <>
          <div className="update-title">You're Up to Date</div>
          <div className="update-version">You are running the latest version.</div>
          <div className="update-actions">
            <button className="btn btn-primary" onClick={handleClose}>
              Close
            </button>
          </div>
        </>
      )}
    </div>
  );
}
