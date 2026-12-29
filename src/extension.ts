// The module 'vscode' contains the VS Code extensibility API
// Import the module and reference it with the alias vscode in your code below
import * as vscode from 'vscode';
import { exchangeCode, openLogin, refreshAccessToken } from './spotifyAuth';
import { getCurrentlyPlaying } from './spotifyPlayer';

// This method is called when your extension is activated
// Your extension is activated the very first time the command is executed
export function activate(context: vscode.ExtensionContext) {

	// Use the console to output diagnostic information (console.log) and errors (console.error)
	// This line of code will only be executed once when your extension is activated
	console.log('Congratulations, your extension "musicdisplay" is now active!');

	// The command has been defined in the package.json file
	// Now provide the implementation of the command with registerCommand
	// The commandId parameter must match the command field in package.json
	const disposable = vscode.commands.registerCommand('musicdisplay.helloWorld', () => {
		// The code you place here will be executed every time your command is executed
		// Display a message box to the user
		vscode.window.showInformationMessage('Hello Vscode!');
	});
	const login = vscode.commands.registerCommand('musicdisplay.login', async () =>{
		const clientId = await vscode.window.showInputBox({
			prompt: 'Spotify client ID',
			ignoreFocusOut: true
		});
		if (!clientId) {
			return;
		}
		await context.secrets.store('spotify.clientId', clientId);

		const clientSecret = await vscode.window.showInputBox({
			prompt: 'Spotify client secret',
			ignoreFocusOut: true,
			password: true
		});
		if(!clientSecret){
			return;
		}
		await context.secrets.store('spotify.clientSecret', clientSecret);

		try {
			const code = await openLogin(clientId);
			vscode.window.showInformationMessage("Code received");
			const tokens = await exchangeCode(code, clientId, clientSecret);
			await context.secrets.store('spotify.refresh_token', tokens.refresh_token);
			vscode.window.showInformationMessage('Logged in');
		} catch (error) {
			vscode.window.showErrorMessage(String(error));
		}
	})

	const provider: vscode.WebviewViewProvider = {
		async resolveWebviewView(view: vscode.WebviewView) {
			const clientId = await context.secrets.get("spotify.clientId");
			const clientSecret = await context.secrets.get("spotify.clientSecret");
			let refresh_token = await context.secrets.get("spotify.refresh_token");
			view.webview.options = {enableScripts: true};
			view.webview.html = `
			<style>
			body { background-color: #141313; color: white; font-family: sans-serif; margin-top:15px }
				#container { padding: 10px; border-radius:4px; background-color:#141313}
				#cover {
					border-radius:4px;
					display: block;
					margin: 0 auto;
					width: min(100%, 200px);
					heigth: min(100%, 200px);
					aspect-ratio: 1 / 1;
					background-color: gray;
				}
			</style>
			<div id="container">
				<img id="cover" alt="" style="width:100%; aspect-ratio:1 / 1; background-color:gray">
				<h2 id="title" style="margin-bottom:0">Nothing playing</h2>
				<p id="artist" style="margin-top:4px">By no one</p>
			</div>
			<script>
			window.addEventListener('message', (event) => {
				document.getElementById('title').textContent = event.data.title;
				document.getElementById('artist').textContent = event.data.artist;
				if(event.data.cover){
					document.getElementById('cover').setAttribute('src',event.data.cover);
				}else{
					document.getElementById('cover').removeAttribute('src')
				}
				});
			</script>
			`;
			if(!clientId || !clientSecret || !refresh_token) return;
			let refreshToken: string = refresh_token
			let accessToken = '';
			let expiresAt = 0;
			let timer: NodeJS.Timeout | undefined;
			let stopped = false;

			const poll = async () => {
				try {
					if(Date.now() >= expiresAt){
						const tokens = await refreshAccessToken(refreshToken, clientId, clientSecret);
						accessToken = tokens.access_token;
						expiresAt = Date.now() + (tokens.expires - 60) * 1000;
						if(tokens.refresh_token){
							refreshToken = tokens.refresh_token;
							await context.secrets.store('spotify.refresh_token', tokens.refresh_token);
						}
					}
					const item = await getCurrentlyPlaying(accessToken);
					if(item){
						view.webview.postMessage({title:item.name, artist:item.artists.map((artist) => artist.name).join(', '), cover:item.album.images[0]?.url});
					}else{
						view.webview.postMessage({title:'Nothing playing', artist:'By no one'});
					}
				} catch (error) {
					console.error(error);
				}
				if (!stopped) {
					timer = setTimeout(poll, 1500);
				}
			};

			view.onDidDispose(() => {
				stopped = true;
				clearTimeout(timer);
			});

			poll();
		}
	};

	const display = vscode.window.registerWebviewViewProvider("musicdisplay.nowPlaying", provider);

	context.subscriptions.push(disposable, login, display);
}

// This method is called when your extension is deactivated
export function deactivate() {}
