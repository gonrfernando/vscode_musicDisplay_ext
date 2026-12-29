

export async function getCurrentlyPlaying(access_token:string) {
    const response = await fetch("https://api.spotify.com/v1/me/player/currently-playing",{
        method:'GET',
        headers:{"Authorization": 'Bearer ' + access_token}
    })
    if(response.status == 204) return null;
    if(!response.ok) throw new Error(`Error ${response.status}: ${await response.text()}`);
    const data = await response.json() as {
        item: {
            name: string;
            artists: { name: string }[];
            album: { images: { url: string }[] };
        } | null;
    };
    return data.item;
}