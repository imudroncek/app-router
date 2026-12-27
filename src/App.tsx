import { Component } from 'preact';
import { type Application, loadCatalog } from './catalog';
import { AppCard } from './components/AppCard';
import { type ThemePreference, parseThemePreference } from './theme';

interface AppProps {
    catalogSource: string;
}

interface AppState {
    apps: Application[];
    preview: boolean;
    theme: ThemePreference;
    loading: boolean;
    error: string | null;
}

const PREVIEW_STORAGE_KEY = 'app-router:preview';
const THEME_STORAGE_KEY = 'app-router:theme';

/** The launcher owns the application catalogue and selected environment. */
export class App extends Component<AppProps, AppState> {
    state: AppState = {
        apps: [],
        preview: this.readPreviewPreference(),
        theme: this.readThemePreference(),
        loading: true,
        error: null,
    };

    private request?: AbortController;

    componentDidMount(): void {
        document.documentElement.dataset.theme = this.state.theme;
        void this.refreshCatalog();
    }

    componentWillUnmount(): void {
        this.request?.abort();
    }

    /** Restore the last selected mode, even after returning from an app. */
    private readPreviewPreference(): boolean {
        try {
            return localStorage.getItem(PREVIEW_STORAGE_KEY) === 'true';
        } catch {
            return false;
        }
    }

    /** Toggle the environment and remember it when browser storage is available. */
    private setPreview = (preview: boolean): void => {
        this.setState({ preview });
        try {
            localStorage.setItem(PREVIEW_STORAGE_KEY, String(preview));
        } catch {
            // The switch still works if browser storage is blocked.
        }
    };

    /** Restore the appearance setting, defaulting to the system preference. */
    private readThemePreference(): ThemePreference {
        try {
            return parseThemePreference(localStorage.getItem(THEME_STORAGE_KEY));
        } catch {
            return 'system';
        }
    }

    /** Apply and remember the appearance without affecting the linked apps. */
    private setTheme = (theme: ThemePreference): void => {
        this.setState({ theme });
        document.documentElement.dataset.theme = theme;
        try {
            localStorage.setItem(THEME_STORAGE_KEY, theme);
        } catch {
            // The preference still works for this visit.
        }
    };

    /** Fetch the current catalogue and expose failures through a retryable UI. */
    private refreshCatalog = async (): Promise<void> => {
        this.request?.abort();
        const request = new AbortController();
        this.request = request;
        this.setState({ loading: true, error: null });

        try {
            const apps = await loadCatalog(this.props.catalogSource, request.signal);
            if (!request.signal.aborted) {
                this.setState({ apps, loading: false });
            }
        } catch (error) {
            if (!request.signal.aborted) {
                this.setState({
                    error: error instanceof Error ? error.message : 'Unable to load applications.',
                    loading: false,
                });
            }
        }
    };

    render() {
        const { apps, preview, theme, loading, error } = this.state;
        return (
            <div class={preview ? 'launcher preview' : 'launcher'}>
                <main class="container launcher-layout">
                    <section class="applications" aria-labelledby="applications-heading">
                        <header class="toolbar">
                            <h1 id="applications-heading">Applications</h1>
                            {preview && <span class="preview-indicator">Preview</span>}
                        </header>
                        {loading && <p class="status" role="status">Loading applications…</p>}
                        {!loading && error && (
                            <section class="status error" role="alert">
                                <h2>Couldn't load applications</h2>
                                <p>{error}</p>
                                <button onClick={this.refreshCatalog}>Try again</button>
                            </section>
                        )}
                        {!loading && !error && (
                            apps.length === 0
                                ? <p class="status">No applications have been configured yet.</p>
                                : <section class="app-grid" aria-label="Applications">
                                    {apps.map(app => <AppCard key={app.path} app={app} preview={preview} />)}
                                </section>
                        )}
                    </section>
                    <aside class="settings" aria-labelledby="settings-heading">
                        <h2 id="settings-heading">Settings</h2>
                        <div class="settings-panel">
                            <label class="preview-control">
                                <span>Preview</span>
                                <input type="checkbox" role="switch" checked={preview}
                                    onChange={event => this.setPreview(event.currentTarget.checked)} />
                                <span class="switch-track" aria-hidden="true" />
                            </label>
                            <fieldset class="theme-control">
                                <legend>Appearance</legend>
                                <div class="theme-options">
                                    {(['system', 'light', 'dark'] as const).map(option => (
                                        <label key={option}>
                                            <input type="radio" name="theme" value={option} checked={theme === option}
                                                onChange={() => this.setTheme(option)} />
                                            <span>{option[0].toUpperCase() + option.slice(1)}</span>
                                        </label>
                                    ))}
                                </div>
                            </fieldset>
                        </div>
                    </aside>
                </main>
            </div>
        );
    }
}
