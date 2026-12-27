import { Component } from 'preact';
import { type Application, resolveApplicationUrls } from '../catalog';
import { getContrastColor } from '../colors';
import { loadAppColor } from '../appTheme';

interface CardProps {
    app: Application;
    preview: boolean;
}

interface CardState {
    failedIcon: string | null;
    colorSource: string | null;
    detectedColor?: string;
}

/** A clickable application card with a fallback if its current icon is missing. */
export class AppCard extends Component<CardProps, CardState> {
    state: CardState = { failedIcon: null, colorSource: null };

    private colorRequest?: AbortController;

    componentDidMount(): void {
        void this.refreshColor();
    }

    componentDidUpdate(previousProps: CardProps): void {
        const previousUrl = resolveApplicationUrls(previousProps.app, previousProps.preview).app;
        const currentUrl = resolveApplicationUrls(this.props.app, this.props.preview).app;
        if (previousUrl !== currentUrl) {
            void this.refreshColor();
        }
    }

    componentWillUnmount(): void {
        this.colorRequest?.abort();
    }

    /** Fetch the selected build's color without blocking the card. */
    private async refreshColor(): Promise<void> {
        this.colorRequest?.abort();
        const request = new AbortController();
        this.colorRequest = request;
        const url = resolveApplicationUrls(this.props.app, this.props.preview).app;
        this.setState({ colorSource: url, detectedColor: undefined });

        const color = await loadAppColor(url, request.signal);
        if (!request.signal.aborted) {
            this.setState({ colorSource: url, detectedColor: color });
        }
    }

    render() {
        const { app, preview } = this.props;
        const urls = resolveApplicationUrls(app, preview);
        const initials = app.name.split(/\s+/).slice(0, 2).map(word => word[0]).join('').toUpperCase();

        const color = this.state.colorSource === urls.app ? this.state.detectedColor : undefined;
        const hoverStyle = color ? {
            '--app-hover-background': color,
            '--app-hover-text': getContrastColor(color),
        } : undefined;

        return (
            <a class="app-card" href={urls.app} style={hoverStyle}>
                <span class="app-icon" aria-hidden="true">
                    {this.state.failedIcon === urls.icon
                        ? <span class="icon-fallback">{initials}</span>
                        : <img key={urls.icon} src={urls.icon} alt="" width="72" height="72"
                            onError={() => this.setState({ failedIcon: urls.icon })} />}
                </span>
                <h2>{app.name}</h2>
                <p>{app.description}</p>
            </a>
        );
    }
}
