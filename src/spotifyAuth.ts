import * as crypto from 'crypto';
import * as vscode from 'vscode';
import * as http from 'http';

const REDIRECT_URI = 'http://127.0.0.1:8888/callback';

export async function openLogin(clientId: string) {
    const state = crypto.randomUUID();
	const params = new URLSearchParams({
        "client_id":clientId,
        "response_type":'code',
        "redirect_uri":'http://127.0.0.1:8888/callback',
        "scope":'user-read-currently-playing',
        "state":state
    });
    const code = waitForCode(state);
    await vscode.env.openExternal(
        vscode.Uri.parse(`https://accounts.spotify.com/authorize?${params}`)
    );
    return await code;
}

function waitForCode(expectedState: string): Promise<string> {
	return new Promise((resolve, reject) => {
		const server = http.createServer((req, res) => {
			const url = new URL(req.url ?? '/', 'http://127.0.0.1:8888');
			if (url.searchParams.get('state') != expectedState){
                res.end("Error, close this tab");
                return;
            }
			const code = url.searchParams.get('code');
            res.end("You can close this tab");
            server.close();
            if(code){
                resolve(code);
            }else{
                reject(new Error("Login failed"));
            }
		});
		server.on('error', reject);
		server.listen(8888, '127.0.0.1');
	});
}

export async function exchangeCode(code: string, clientId: string, clientSecret: string){
    const response = await fetch('https://accounts.spotify.com/api/token', {
        method: 'POST',
        signal: AbortSignal.timeout(10000),
        headers: {
            Authorization: 'Basic ' + Buffer.from(`${clientId}:${clientSecret}`).toString('base64')
        },
        body: new URLSearchParams({
            "grant_type": "authorization_code",
            "code": code,
            "redirect_uri": REDIRECT_URI
        })
    });
    if(response.ok == false){
        throw new Error(`Token error ${response.status}: ${await response.text()}`);
    }
    return await response.json() as { access_token: string; refresh_token: string };

}

export async function refreshAccessToken(refresh_token: string, clientId: string, clientSecret: string) {
    const response = await fetch('https://accounts.spotify.com/api/token', {
        method: 'POST',
        signal: AbortSignal.timeout(10000),
        headers: {
            Authorization: 'Basic ' + Buffer.from(`${clientId}:${clientSecret}`).toString('base64')
        },
        body: new URLSearchParams({
            "grant_type": "refresh_token",
            "refresh_token": refresh_token,
        })
    });
    if(response.ok == false){
        throw new Error(`Token error ${response.status}: ${await response.text()}`);
    }
    return await response.json() as { access_token: string; expires: number; refresh_token?: string};
}