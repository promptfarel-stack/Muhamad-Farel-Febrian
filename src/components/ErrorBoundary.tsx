import React from 'react';
import { RefreshCw, AlertTriangle } from 'lucide-react';

interface ErrorBoundaryProps {
  children: React.ReactNode;
  resetKey?: string | number;
  title?: string;
  compact?: boolean;
}

interface ErrorBoundaryState {
  hasError: boolean;
  errorMsg: string;
  isChunkError: boolean;
}

export class ErrorBoundary extends React.Component<ErrorBoundaryProps, ErrorBoundaryState> {
  constructor(props: ErrorBoundaryProps) {
    super(props);
    this.state = { hasError: false, errorMsg: '', isChunkError: false };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    const raw = String(error?.message || '');
    const isChunkError =
      /dynamically imported module|loading chunk|failed to fetch/i.test(raw);
    return {
      hasError: true,
      errorMsg: isChunkError
        ? 'Sebagian halaman gagal dimuat (kemungkinan koneksi terputus atau aplikasi baru diperbarui). Silakan muat ulang halaman.'
        : raw || 'Terjadi kesalahan yang tidak terduga pada halaman ini.',
      isChunkError,
    };
  }

  componentDidUpdate(prevProps: ErrorBoundaryProps) {
    if (this.state.hasError && prevProps.resetKey !== this.props.resetKey) {
      this.setState({ hasError: false, errorMsg: '', isChunkError: false });
    }
  }

  componentDidCatch(error: Error) {
    console.error('[UI ErrorBoundary]', error);
  }

  private handleRetry = () => {
    this.setState({ hasError: false, errorMsg: '', isChunkError: false });
  };

  render() {
    if (!this.state.hasError) {
      return this.props.children;
    }

    let friendly = this.state.errorMsg;
    try {
      const parsed = JSON.parse(this.state.errorMsg) as { error?: string };
      if (parsed?.error) {
        friendly = `Akses database terbatas: ${parsed.error}`;
      }
    } catch {
      // keep message as-is
    }

    if (this.props.compact) {
      return (
        <div className="bg-white border border-amber-200 rounded-xl p-8 text-center space-y-4">
          <div className="w-11 h-11 rounded-full bg-amber-50 text-amber-700 mx-auto flex items-center justify-center">
            <AlertTriangle className="w-5 h-5" />
          </div>
          <div className="space-y-1">
            <h2 className="text-base font-bold text-slate-900">
              {this.props.title || 'Modul Sedang Mengalami Kendala'}
            </h2>
            <p className="text-sm text-slate-600 max-w-lg mx-auto">{friendly}</p>
          </div>
          <div className="flex flex-wrap items-center justify-center gap-2">
            {!this.state.isChunkError && (
              <button
                type="button"
                onClick={this.handleRetry}
                className="px-4 py-2 text-sm font-semibold border border-slate-300 text-slate-700 hover:bg-slate-50 rounded-lg cursor-pointer"
              >
                Coba Lagi
              </button>
            )}
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-sm font-semibold bg-[#0B4EA2] text-white hover:bg-[#093d80] rounded-lg cursor-pointer"
            >
              <RefreshCw className="w-4 h-4" />
              Muat Ulang Halaman
            </button>
          </div>
        </div>
      );
    }

    return (
      <div className="min-h-screen bg-[#F5F7FA] flex items-center justify-center p-6">
        <div className="max-w-md w-full bg-white border border-slate-200 rounded-xl p-6 space-y-4 shadow-sm">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-full bg-amber-50 text-amber-700 flex items-center justify-center shrink-0">
              <AlertTriangle className="w-5 h-5" />
            </div>
            <h2 className="text-lg font-bold text-slate-900">
              {this.props.title || 'Terjadi Kendala Aplikasi'}
            </h2>
          </div>
          <p className="text-sm text-slate-600 leading-relaxed">{friendly}</p>
          <button
            type="button"
            onClick={() => window.location.reload()}
            className="inline-flex items-center gap-2 px-4 py-2 text-sm font-semibold bg-[#0B4EA2] text-white hover:bg-[#093d80] rounded-lg cursor-pointer"
          >
            <RefreshCw className="w-4 h-4" />
            Muat Ulang Aplikasi
          </button>
        </div>
      </div>
    );
  }
}
