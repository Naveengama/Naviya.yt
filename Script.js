const API_KEY = "AIzaSyDMuFPu_ecXwx1-dnshIJgFmkSnfLIcmJc"; // ආරක්ෂාව සඳහා පසුව මෙය වෙනස් කරන්න

let currentVideo = null;
let watchHistory = JSON.parse(localStorage.getItem("naviya_yt_history") || "[]");

let homeState = { query: "trending", nextPageToken: "", loading: false };
let shortsState = { query: "viral shorts", nextPageToken: "", loading: false };

function switchTab(tab) {
    document.querySelectorAll('.view').forEach(v => v.classList.remove('active'));
    document.querySelectorAll('.nav-btn').forEach(b => b.classList.remove('active'));
    
    const targetView = document.getElementById('view-' + tab);
    if (targetView) targetView.classList.add('active');
    
    const btn = document.querySelector('.nav-btn[data-tab="' + tab + '"]');
    if (btn) btn.classList.add('active');

    if (tab === 'you') renderHistory();
    if (tab === 'shorts') loadShortsVideos(shortsState.query, true);
}

function openSearch() {
    document.getElementById("search-bar").classList.add("active");
    document.getElementById("search-input").focus();
}

function closeSearch() {
    document.getElementById("search-bar").classList.remove("active");
}

function runSearch() {
    const q = document.getElementById("search-input").value.trim();
    if (!q) return;
    closeSearch();
    switchTab("home");
    loadHomeVideos(q, true);
}

function selectChip(el, query) {
    document.querySelectorAll(".chip").forEach(c => c.classList.remove("active"));
    el.classList.add("active");
    loadHomeVideos(query, true);
}

function escapeHtml(s) {
    return (s || "")
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;");
}

function addToHistory(video) {
    watchHistory = [video, ...watchHistory.filter(v => v.id !== video.id)].slice(0, 20);
    localStorage.setItem("naviya_yt_history", JSON.stringify(watchHistory));
    renderHistory();
}

function clearHistory() {
    watchHistory = [];
    localStorage.removeItem("naviya_yt_history");
    renderHistory();
}

function renderHistory() {
    const row = document.getElementById("history-row");
    if (!row) return;
    if (watchHistory.length === 0) {
        row.innerHTML = `<p style="color:#888; font-size:13px;">No history yet.</p>`;
        return;
    }
    row.innerHTML = watchHistory.map(v => `
        <div class="history-card" onclick="openVideo('${v.id}', '${escapeHtml(v.title)}', '${escapeHtml(v.channel)}', '${v.thumbnail}')">
            <img src="${v.thumbnail}" alt="">
            <div class="h-title">${escapeHtml(v.title)}</div>
        </div>
    `).join("");
}

function openVideo(id, title, channel, thumbnail) {
    currentVideo = { id, title, channel, thumbnail };
    addToHistory(currentVideo);
    
    document.getElementById("modal-title").textContent = title;
    document.getElementById("modal-channel").textContent = channel;
    document.getElementById("player-frame-wrap").innerHTML = 
        `<iframe src="https://www.youtube.com/embed/${id}?autoplay=1&rel=0" frameborder="0" allow="autoplay; encrypted-media" allowfullscreen></iframe>`;
    
    document.getElementById("player-modal").classList.add("active");
    document.getElementById("mini-player").classList.remove("active");
    document.getElementById("player-modal").scrollTop = 0;

    if ("mediaSession" in navigator) {
        navigator.mediaSession.metadata = new MediaMetadata({
            title: title,
            artist: channel,
            artwork: [{ src: thumbnail, sizes: "480x360", type: "image/jpeg" }]
        });
    }
}

function minimizePlayer() {
    if (!currentVideo) return;
    document.getElementById("mini-title").textContent = currentVideo.title;
    document.getElementById("mini-channel").textContent = currentVideo.channel;
    document.getElementById("player-modal").classList.remove("active");
    document.getElementById("mini-player").classList.add("active");
}

function restorePlayer() {
    if (!currentVideo) return;
    document.getElementById("player-modal").classList.add("active");
    document.getElementById("mini-player").classList.remove("active");
}

function stopPlayer() {
    currentVideo = null;
    document.getElementById("player-frame-wrap").innerHTML = "";
    document.getElementById("player-modal").classList.remove("active");
    document.getElementById("mini-player").classList.remove("active");
}

async function loadHomeVideos(query, reset = false) {
    const container = document.getElementById("home-feed");
    if (!container || homeState.loading) return;
    if (!reset && !homeState.nextPageToken) return;

    if (reset) {
        homeState.query = query;
        homeState.nextPageToken = "";
        container.innerHTML = "";
    }

    homeState.loading = true;
    const pageParam = homeState.nextPageToken ? `&pageToken=${homeState.nextPageToken}` : "";
    const url = `https://www.googleapis.com/youtube/v3/search?part=snippet&type=video&maxResults=10&q=${encodeURIComponent(homeState.query)}&key=${API_KEY}${pageParam}`;

    try {
        const res = await fetch(url);
        const data = await res.json();
        homeState.nextPageToken = data.nextPageToken || "";
        
        const items = (data.items || [])
            .filter(i => i.id && i.id.videoId)
            .map(i => ({
                id: i.id.videoId,
                title: i.snippet.title,
                channel: i.snippet.channelTitle,
                thumbnail: i.snippet.thumbnails.high.url || i.snippet.thumbnails.medium.url
            }));

        const html = items.map(v => `
            <div class="video-card" onclick="openVideo('${v.id}', '${escapeHtml(v.title)}', '${escapeHtml(v.channel)}', '${v.thumbnail}')">
                <div class="thumb-wrap">
                    <img src="${v.thumbnail}" alt="">
                </div>
                <div class="video-meta">
                    <div class="avatar">${escapeHtml(v.channel.charAt(0).toUpperCase())}</div>
                    <div class="meta-text">
                        <div class="video-title">${escapeHtml(v.title)}</div>
                        <div class="video-sub">${escapeHtml(v.channel)}</div>
                    </div>
                </div>
            </div>
        `).join("");

        container.insertAdjacentHTML("beforeend", html);
    } catch (e) {
        container.innerHTML = `<div class="msg">Failed to load videos. Check your API key.</div>`;
    } finally {
        homeState.loading = false;
    }
}

async function loadShortsVideos(query, reset = false) {
    const container = document.getElementById("view-shorts");
    if (!container || shortsState.loading) return;
    if (!reset && !shortsState.nextPageToken) return;

    if (reset) {
        shortsState.query = query || "viral shorts";
        shortsState.nextPageToken = "";
        container.innerHTML = "";
    }

    shortsState.loading = true;
    const pageParam = shortsState.nextPageToken ? `&pageToken=${shortsState.nextPageToken}` : "";
    const url = `https://www.googleapis.com/youtube/v3/search?part=snippet&type=video&videoDuration=short&maxResults=10&q=${encodeURIComponent(shortsState.query)}&key=${API_KEY}${pageParam}`;

    try {
        const res = await fetch(url);
        const data = await res.json();
        shortsState.nextPageToken = data.nextPageToken || "";

        const items = (data.items || [])
            .filter(i => i.id && i.id.videoId)
            .map(i => ({
                id: i.id.videoId,
                title: i.snippet.title,
                channel: i.snippet.channelTitle,
                thumbnail: i.snippet.thumbnails.high.url || i.snippet.thumbnails.medium.url
            }));

        const html = items.map(v => `
            <div class="video-card" onclick="openVideo('${v.id}', '${escapeHtml(v.title)}', '${escapeHtml(v.channel)}', '${v.thumbnail}')">
                <div class="thumb-wrap">
                    <img src="${v.thumbnail}" alt="">
                </div>
                <div class="video-meta">
                    <div class="avatar">${escapeHtml(v.channel.charAt(0).toUpperCase())}</div>
                    <div class="meta-text">
                        <div class="video-title">${escapeHtml(v.title)}</div>
                        <div class="video-sub">${escapeHtml(v.channel)}</div>
                    </div>
                </div>
            </div>
        `).join("");

        container.insertAdjacentHTML("beforeend", html);
    } catch (e) {
        container.innerHTML = `<div class="msg">Failed to load shorts.</div>`;
    } finally {
        shortsState.loading = false;
    }
}

// මුලින්ම Home වීඩියෝ ටික load කරන්න
loadHomeVideos(homeState.query, true);
