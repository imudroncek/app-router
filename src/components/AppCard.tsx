import { Component, createRef } from 'preact';
import { type Application, resolveApplicationUrls } from '../catalog';
import { getContrastColor } from '../colors';
import { type AppMetadata, type InstallOptions, loadAppMetadata } from '../appTheme';
import { installApplication, supportsInstall } from '../install';

interface CardProps {
    app: Application;
    preview: boolean;
}

type IconStatus = 'loading' | 'loaded' | 'failed';

interface CardState {
    metadataByUrl: Record<string, AppMetadata>;
    iconsByUrl: Record<string, IconStatus>;
    installPath: string | null;
    installMessage: string | null;
}

/** A card that loads its selected build only as it approaches the viewport. */
export class AppCard extends Component<CardProps, CardState> {
    state: CardState = {
        metadataByUrl: {},
        iconsByUrl: {},
        installPath: null,
        installMessage: null,
    };

    private readonly card = createRef<HTMLElement>();
    private observer?: IntersectionObserver;
    private nearViewport = false;
    private metadataRequest?: AbortController;
    private installAttempt = 0;

    componentDidMount(): void {
        // Start slightly before the card scrolls into view. Keep the catalogue
        // text and navigation available even while the icon and metadata load.
        if (typeof IntersectionObserver === 'undefined' || !this.card.current) {
            this.nearViewport = true;
            this.loadCurrentBuild();
            return;
        }

        this.observer = new IntersectionObserver(entries => {
            this.nearViewport = entries[0]?.isIntersecting ?? false;
            if (this.nearViewport) {
                this.loadCurrentBuild();
            }
        }, { rootMargin: '200px' });
        this.observer.observe(this.card.current);
    }

    componentDidUpdate(previousProps: CardProps): void {
        const previousUrl = resolveApplicationUrls(previousProps.app, previousProps.preview).app;
        const currentUrl = resolveApplicationUrls(this.props.app, this.props.preview).app;
        if (previousUrl !== currentUrl) {
            this.metadataRequest?.abort();
            this.metadataRequest = undefined;
            this.installAttempt++;
            this.setState({ installPath: null, installMessage: null });

            // Do not fetch a different build for a card that is offscreen.
            if (this.nearViewport) {
                this.loadCurrentBuild();
            }
        }
    }

    componentWillUnmount(): void {
        this.observer?.disconnect();
        this.metadataRequest?.abort();
        this.installAttempt++;
    }

    /** Request the current icon and refresh metadata once per selected build. */
    private loadCurrentBuild(): void {
        const urls = resolveApplicationUrls(this.props.app, this.props.preview);
        const iconStatus = this.state.iconsByUrl[urls.icon];
        if (!iconStatus || (iconStatus === 'failed' && !this.metadataRequest)) {
            this.setIconStatus(urls.icon, 'loading');
        }
        if (!this.metadataRequest) {
            void this.refreshMetadata(urls.app);
        }
    }

    /** Record icon state separately for live and preview URLs. */
    private setIconStatus(url: string, status: IconStatus): void {
        this.setState(previous => ({
            iconsByUrl: { ...previous.iconsByUrl, [url]: status },
        }));
    }

    /** Keep previously loaded metadata for this build visible while revalidating. */
    private async refreshMetadata(url: string): Promise<void> {
        const request = new AbortController();
        this.metadataRequest = request;

        const metadata = await loadAppMetadata(url, request.signal, supportsInstall());
        if (!request.signal.aborted) {
            this.setState(previous => ({
                metadataByUrl: { ...previous.metadataByUrl, [url]: metadata },
            }));
        }
    }

    /** Open the native prompt immediately; do not navigate if the user cancels. */
    private async install(options: InstallOptions, appPath: string): Promise<void> {
        if (this.state.installPath) {
            return;
        }
        const attempt = ++this.installAttempt;
        this.setState({ installPath: appPath, installMessage: null });
        try {
            await installApplication(options);
        } catch (error) {
            if (attempt === this.installAttempt && !(error instanceof DOMException && error.name === 'AbortError')) {
                this.setState({ installMessage: 'Open the app to install from your browser.' });
            }
        } finally {
            if (attempt === this.installAttempt) {
                this.setState({ installPath: null });
            }
        }
    }

    render() {
        const { app, preview } = this.props;
        const urls = resolveApplicationUrls(app, preview);
        const initials = app.name.split(/\s+/).slice(0, 2).map(word => word[0]).join('').toUpperCase();

        // Never show live metadata or icons for preview, or the reverse.
        const metadata = this.state.metadataByUrl[urls.app] ?? {};
        const hoverStyle = metadata.color ? {
            '--app-hover-background': metadata.color,
            '--app-hover-text': getContrastColor(metadata.color),
        } : undefined;
        const install = supportsInstall() ? metadata.install : undefined;
        const iconStatus = this.state.iconsByUrl[urls.icon];
        const version = metadata.version ? `v${metadata.version}` : '';

        return (
            <article ref={this.card} class="app-card" style={hoverStyle}>
                <span class="app-icon">
                    <span class={iconStatus === 'loaded' ? 'icon-fallback hidden' : 'icon-fallback'} aria-hidden="true">
                        {initials}
                    </span>
                    {Object.keys(this.state.iconsByUrl).filter(url => this.state.iconsByUrl[url] !== 'failed').map(url =>
                        <img key={url} src={url} alt="" width="72" height="72" decoding="async" loading="lazy"
                            class={url === urls.icon && iconStatus === 'loaded' ? 'icon-image visible' : 'icon-image'}
                            onLoad={() => this.setIconStatus(url, 'loaded')}
                            onError={() => this.setIconStatus(url, 'failed')} />
                    )}
                    {install &&
                        <button class="install-button" type="button" disabled={this.state.installPath === urls.app}
                            aria-label={`Install ${app.name}`} title={`Install ${app.name}`}
                            onClick={() => void this.install(install, urls.app)}>
                            <span class="install-badge" aria-hidden="true">↓</span>
                        </button>}
                </span>
                <a class="app-link" href={urls.app}>
                    <h2>{app.name}</h2>
                    <p>{app.description}</p>
                    <span class="app-version" title={version || undefined} aria-hidden={!version}>{version}</span>
                </a>
                {this.state.installMessage &&
                    <p class="install-message" role="status">{this.state.installMessage}</p>}
            </article>
        );
    }
}
