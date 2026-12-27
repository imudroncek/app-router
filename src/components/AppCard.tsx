import { Component } from 'preact';
import { type Application, resolveApplicationUrls } from '../catalog';
import { getContrastColor } from '../colors';
import { type AppMetadata, type InstallOptions, loadAppMetadata } from '../appTheme';
import { installApplication, supportsInstall } from '../install';

interface CardProps {
    app: Application;
    preview: boolean;
}

interface CardState {
    failedIcon: string | null;
    metadataSource: string | null;
    metadata: AppMetadata;
    installing: boolean;
    installMessage: string | null;
}

/** An application card with separate navigation and installation actions. */
export class AppCard extends Component<CardProps, CardState> {
    state: CardState = {
        failedIcon: null,
        metadataSource: null,
        metadata: {},
        installing: false,
        installMessage: null,
    };

    private metadataRequest?: AbortController;

    componentDidMount(): void {
        void this.refreshMetadata();
    }

    componentDidUpdate(previousProps: CardProps): void {
        const previousUrl = resolveApplicationUrls(previousProps.app, previousProps.preview).app;
        const currentUrl = resolveApplicationUrls(this.props.app, this.props.preview).app;
        if (previousUrl !== currentUrl) {
            void this.refreshMetadata();
        }
    }

    componentWillUnmount(): void {
        this.metadataRequest?.abort();
    }

    /** Fetch the selected build's metadata without blocking navigation. */
    private async refreshMetadata(): Promise<void> {
        this.metadataRequest?.abort();
        const request = new AbortController();
        this.metadataRequest = request;
        const url = resolveApplicationUrls(this.props.app, this.props.preview).app;
        this.setState({ metadataSource: url, metadata: {}, installing: false, installMessage: null });

        const metadata = await loadAppMetadata(url, request.signal);
        if (!request.signal.aborted) {
            this.setState({ metadataSource: url, metadata });
        }
    }

    /** Open the native prompt immediately; do not navigate if the user cancels. */
    private async install(options: InstallOptions): Promise<void> {
        if (this.state.installing) {
            return;
        }
        const request = this.metadataRequest;
        this.setState({ installing: true, installMessage: null });
        try {
            await installApplication(options);
        } catch (error) {
            if (!request?.signal.aborted && !(error instanceof DOMException && error.name === 'AbortError')) {
                this.setState({ installMessage: 'Open the app to install from your browser.' });
            }
        } finally {
            if (!request?.signal.aborted) {
                this.setState({ installing: false });
            }
        }
    }

    render() {
        const { app, preview } = this.props;
        const urls = resolveApplicationUrls(app, preview);
        const initials = app.name.split(/\s+/).slice(0, 2).map(word => word[0]).join('').toUpperCase();

        const current = this.state.metadataSource === urls.app;
        const metadata = current ? this.state.metadata : {};
        const hoverStyle = metadata.color ? {
            '--app-hover-background': metadata.color,
            '--app-hover-text': getContrastColor(metadata.color),
        } : undefined;
        const install = supportsInstall() ? metadata.install : undefined;
        const icon = this.state.failedIcon === urls.icon
            ? <span class="icon-fallback">{initials}</span>
            : <img key={urls.icon} src={urls.icon} alt="" width="72" height="72"
                onError={() => this.setState({ failedIcon: urls.icon })} />;

        return (
            <article class="app-card" style={hoverStyle}>
                {install
                    ? <button class="app-icon install-button" type="button" disabled={this.state.installing}
                        aria-label={`Install ${app.name}`} title={`Install ${app.name}`}
                        onClick={() => void this.install(install)}>
                        {icon}
                        <span class="install-badge" aria-hidden="true">↓</span>
                    </button>
                    : <span class="app-icon" aria-hidden="true">{icon}</span>}
                <a class="app-link" href={urls.app}>
                    <h2>{app.name}</h2>
                    <p>{app.description}</p>
                    {metadata.version && <span class="app-version">v{metadata.version}</span>}
                </a>
                {current && this.state.installMessage &&
                    <p class="install-message" role="status">{this.state.installMessage}</p>}
            </article>
        );
    }
}
