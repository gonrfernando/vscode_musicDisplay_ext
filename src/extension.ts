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
			const refresh_token = await context.secrets.get("spotify.refresh_token");
			view.webview.options = {enableScripts: true};
			view.webview.html = `
			<div id="container", style="padding:3px">
			<div style="height:150px; width:150px; backgroud-color:gray">
			</div>
			<h2 id="title" style="margin-bottom:0">That's life</h2>
			<hp id="artist" style="margin-top:4px">Michael Bublé</hp>
			</div>
			<script>
			window.addEventListener('message', (event) => {
				document.getElementById('title').textContent = event.data.title;
				});
			</script>
			`;
			if(!clientId || !clientSecret || !refresh_token) return;
			const tokens = await refreshAccessToken(refresh_token, clientId, clientSecret);
			vscode.window.showInformationMessage("Got accesss token");
			const item = await getCurrentlyPlaying(tokens.access_token);
			if(item){
				view.webview.postMessage({title:item.name})
			}
		}
	};

	const display = vscode.window.registerWebviewViewProvider("musicdisplay.nowPlaying", provider);

	context.subscriptions.push(disposable, login, display);
}

// This method is called when your extension is deactivated
export function deactivate() {}
