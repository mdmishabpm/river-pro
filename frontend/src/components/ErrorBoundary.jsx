import { Component } from "react";

/**
 * Last-resort boundary so a render failure inside one view never leaves the
 * operator staring at a blank page.
 */
export default class ErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { error: null };
  }

  static getDerivedStateFromError(error) {
    return { error };
  }

  componentDidCatch(error, info) {
    // eslint-disable-next-line no-console
    console.error("RiverGuard console crashed:", error, info);
  }

  handleReset = () => {
    this.setState({ error: null });
  };

  render() {
    const { error } = this.state;

    if (!error) return this.props.children;

    return (
      <div className="grid min-h-screen place-items-center bg-abyss-950 px-5">
        <div className="panel edge-light w-full max-w-md p-6">
          <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-rose-300">
            Console exception
          </p>
          <h1 className="mt-2 text-lg font-semibold text-white">
            The telemetry console stopped unexpectedly
          </h1>
          <p className="mt-2 text-xs leading-relaxed text-slate-400">
            {error?.message || "Unknown rendering error."}
          </p>
          <div className="mt-4 flex gap-2">
            <button type="button" onClick={this.handleReset} className="btn btn-primary">
              Retry render
            </button>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="btn btn-ghost"
            >
              Reload console
            </button>
          </div>
        </div>
      </div>
    );
  }
}
