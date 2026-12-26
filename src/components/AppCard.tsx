import { Component } from 'preact';
import { type Application, resolveApplicationUrls } from '../catalog';

interface CardProps {
    app: Application;
    preview: boolean;
}

interface CardState {
    failedIcon: string | null;
}

/** A clickable application card with a fallback if its current icon is missing. */
export class AppCard extends Component<CardProps, CardState> {
    state: CardState = { failedIcon: null };

    render() {
        const { app, preview } = this.props;
        const urls = resolveApplicationUrls(app, preview);
        const initials = app.name.split(/\s+/).slice(0, 2).map(word => word[0]).join('').toUpperCase();

        return (
            <a class="app-card" href={urls.app}>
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
