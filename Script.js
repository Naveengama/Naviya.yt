const API_KEY = "AIzaSyDMuFPu_ecXwx1-dnshIJgFmkSnfLIcmJc";

let currentVideo = null;
let watchHistory = JSON.parse(localStorage.getItem("naviya_yt_history") || "[]");

let homeState = { query: "trending", nextPageToken: "", loading: false };
let shortsState = { query: "viral shorts", nextPageToken: "", loading: false };

function switchTab(tab) {
  document.querySelectorAll(".view").forEach(v => v.classList.remove("active"));
  document.querySelectorAll(".nav-btn").forEach(b => b.classList.remove("active"));
  document.getElementById("view-" + tab).classList.add("active");
  const btn = document.querySelector('.nav-btn[data-tab="' + tab + '"]');
  if (btn) btn.classList.add("active");
  if (tab === "you") renderHistory();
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

function escapeHtml(str) {
  return String(str || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function addToHistory(video) {
  watchHistory = [video, ...watchHistory.filter(v => v.videoId !== video.videoId)].slice(0, 25);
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
  if (!watchHistory.length) {
    row.innerHTML = "<p style='color:#888; font-size:13px;'>No history yet.</p>";
    return;
  }
  row.innerHTML = watchHistory.map(v => `
    <div class="history-card" onclick='openVideo(${JSON.stringify(v).replace(/'/g, "&apos;")})'>
      <img src="${v.thumbnail}" alt="" />
      <div class="h-title">${escapeHtml(v.title)}</div>
    </div>
  `).join("");
}

function openVideo(video) {
  currentVideo = video;
  addToHistory(video);

  document.getElementById("modal-title").textContent = video.title;
  document.getElementById("modal-channel").textContent = video.channel;
  document.getElementById("modal-avatar").textContent = (video.channel || "C").charAt(0).toUpperCase();
  document.getElementById("player-frame-wrap").innerHTML =
    `<iframe src="https://www.youtube.com/embed/${video.videoId}?autoplay=1&playsinline=1&enablejsapi=1&rel=0" allow="autoplay; encrypted-media; picture-in-picture" allowfullscreen></iframe>`;

  document.getElementById("player-modal").classList.add("active");
  document.getElementById("mini-player").classList.remove("active");
  document.getElementById("player-modal").scrollTop = 0;

  if ("mediaSession" in navigator) {
    navigator.mediaSession.metadata = new MediaMetadata({
      title: video.title,
      artist: video.channel,
      artwork: [{ src: video.thumbnail, sizes: "480x360", type: "image/jpeg" }]
    });
  }

  loadRelatedVideos(video.channel || video.title, video.videoId);
}

function minimizePlayer() {
  if (!currentVideo) return;
  document.getElementById("player-modal").classList.remove("active");
  document.getElementById("mini-title").textContent = currentVideo.title;
  document.getElementById("mini-player").classList.add("active");
}

function restorePlayer() {
  if (!currentVideo) return;
  document.getElementById("mini-player").classList.remove("active");
  document.getElementById("player-modal").classList.add("active");
}

function stopPlayer() {
  currentVideo = null;
  document.getElementById("player-frame-wrap").innerHTML = "";
  document.getElementById("player-modal").classList.remove("active");
  document.getElementById("mini-player").classList.remove("active");
}

async function loadHomeVideos(query, reset = false) {
  const container = document.getElementById("home-feed");
  if (homeState.loading) return;
  if (!reset && !homeState.nextPageToken) return;

  if (reset) {
    homeState.query = query;
    homeState.nextPageToken = "";
    container.innerHTML = "";
  }

  if (!API_KEY || API_KEY === "AIzaSyDMuFPu_ecXwx1-dnshIJgFmkSnfLIcmJc") {
    container.innerHTML = "<div class='msg'>Add your YouTube Data API key inside script.js.</div>";
    return;
  }

  homeState.loading = true;
  const pageParam = homeState.nextPageToken ? `&pageToken=${homeState.nextPageToken}` : "";
  const url = `https://www.googleapis.com/youtube/v3/search?part=snippet&type=video&videoDuration=medium&maxResults=12&q=${encodeURIComponent(homeState.query)}${pageParam}&key=${API_KEY}`;

  try {
    const res = await fetch(url);
    const data = await res.json();
    homeState.nextPageToken = data.nextPageToken || "";

    const items = (data.items || [])
      .filter(i => i.id && i.id.videoId)
      .map(i => ({
        videoId: i.id.videoId,
        title: i.snippet.title,
        channel: i.snippet.channelTitle,
        thumbnail: i.snippet.thumbnails.high?.url || i.snippet.thumbnails.medium?.url || ""
      }))
      .filter(v => !/#shorts?/i.test(v.title));

    const html = items.map(v => `
      <div class="video-card" onclick='openVideo(${JSON.stringify(v).replace(/'/g, "&apos;")})'>
        <div class="thumb-wrap">
          <img src="${v.thumbnail}" alt="" />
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
    if (reset) {
      container.innerHTML = "<div class='msg'>Failed to load videos. Check your API key or quota.</div>";
    }
  } finally {
    homeState.loading = false;
  }
}

async function loadShortsVideos(query, reset = false) {
  const container = document.getElementById("view-shorts");
  if (shortsState.loading) return;
  if (!reset && !shortsState.nextPageToken) return;

  if (reset) {
    shortsState.query = query;
    shortsState.nextPageToken = "";
    container.innerHTML = "";
  }

  if (!API_KEY || API_KEY === "YOUR_YOUTUBE_API_KEY") {
    container.innerHTML = "<div class='msg'>Add your YouTube Data API key inside script.js.</div>";
    return;
  }

  shortsState.loading = true;
  const pageParam = shortsState.nextPageToken ? `&pageToken=${shortsState.nextPageToken}` : "";
  const url = `https://www.googleapis.com/youtube/v3/search?part=snippet&type=video&videoDuration=short&maxResults=8&q=${encodeURIComponent(shortsState.query + " #shorts")}${pageParam}&key=${API_KEY}`;

  try {
    const res = await fetch(url);
    const data = await res.json();
    shortsState.nextPageToken = data.nextPageToken || "";

    const items = (data.items || [])
      .filter(i => i.id && i.id.videoId)
      .map(i => ({
        videoId: i.id.videoId,
        title: i.snippet.title,
        channel: i.snippet.channelTitle
      }));

    const html = items.map(v => `
      <div class="short-slide">
        <iframe
          src="https://www.youtube.com/embed/${v.videoId}?playsinline=1&rel=0"
          allow="autoplay; encrypted-media"
          allowfullscreen
        ></iframe>
        <div class="short-overlay">
          <div style="font-size:14px; font-weight:700;">@${escapeHtml(v.channel)}</div>
          <div style="font-size:13px; margin-top:4px;">${escapeHtml(v.title)}</div>
        </div>
        <div class="short-actions">
          <div class="short-action-item"><span>&#10084;</span><span>Like</span></div>
          <div class="short-action-item"><span>&#128172;</span><span>Chat</span></div>
          <div class="short-action-item"><span>&#10148;</span><span>Share</span></div>
        </div>
      </div>
    `).join("");

    container.insertAdjacentHTML("beforeend", html);
  } catch (e) {
    if (reset) {
      container.innerHTML = "<div class='msg'>Failed to load Shorts.</div>";
    }
  } finally {
    shortsState.loading = false;
  }
}

async function loadSubsVideos(query) {
  const container = document.getElementById("subs-feed");
  if (!API_KEY || API_KEY === "YOUR_YOUTUBE_API_KEY") {
    container.innerHTML = "<div class='msg'>Add your YouTube Data API key inside script.js.</div>";
    return;
  }
  const url = `https://www.googleapis.com/youtube/v3/search?part=snippet&type=video&videoDuration=medium&maxResults=12&q=${encodeURIComponent(query)}&key=${API_KEY}`;
  try {
    const res = await fetch(url);
    const data = await res.json();
    const items = (data.items || [])
      .filter(i => i.id && i.id.videoId)
      .map(i => ({
        videoId: i.id.videoId,
        title: i.snippet.title,
        channel: i.snippet.channelTitle,
        thumbnail: i.snippet.thumbnails.high?.url || i.snippet.thumbnails.medium?.url || ""
      }));

    container.innerHTML = items.map(v => `
      <div class="video-card" onclick='openVideo(${JSON.stringify(v).replace(/'/g, "&apos;")})'>
        <div class="thumb-wrap">
          <img src="${v.thumbnail}" alt="" />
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
  } catch (e) {
    container.innerHTML = "<div class='msg'>Failed to load subscriptions.</div>";
  }
}

async function loadRelatedVideos(query, currentVideoId) {
  const box = document.getElementById("related-videos");
  if (!box || !API_KEY || API_KEY === "YOUR_YOUTUBE_API_KEY") return;

  box.innerHTML = "<div class='msg' style='padding:10px;'>Loading videos...</div>";
  const url = `https://www.googleapis.com/youtube/v3/search?part=snippet&type=video&videoDuration=medium&maxResults=8&q=${encodeURIComponent(query)}&key=${API_KEY}`;

  try {
    const res = await fetch(url);
    const data = await res.json();
    const items = (data.items || [])
      .filter(i => i.id && i.id.videoId && i.id.videoId !== currentVideoId)
      .map(i => ({
        videoId: i.id.videoId,
        title: i.snippet.title,
        channel: i.snippet.channelTitle,
        thumbnail: i.snippet.thumbnails.high?.url || i.snippet.thumbnails.medium?.url || ""
      }));

    if (!items.length) {
      box.innerHTML = "<div class='msg' style='padding:10px;'>No related videos.</div>";
      return;
    }

    box.innerHTML = items.map(v => `
      <div class="related-card" onclick='openVideo(${JSON.stringify(v).replace(/'/g, "&apos;")})'>
        <div class="related-thumb">
          <img src="${v.thumbnail}" alt="" />
        </div>
        <div class="related-meta">
          <div class="related-video-title">${escapeHtml(v.title)}</div>
          <div class="related-channel">${escapeHtml(v.channel)}</div>
        </div>
      </div>
    `).join("");
  } catch (e) {
    box.innerHTML = "<div class='msg' style='padding:10px;'>Could not load more videos.</div>";
  }
}

window.addEventListener("scroll", () => {
  const homeView = document.getElementById("view-home");
  if (!homeView.classList.contains("active")) return;
  if (window.innerHeight + window.scrollY >= document.body.offsetHeight - 400) {
    loadHomeVideos(homeState.query, false);
  }
});

document.getElementById("view-shorts").addEventListener("scroll", function () {
  if (this.scrollTop + this.clientHeight >= this.scrollHeight - this.clientHeight) {
    loadShortsVideos(shortsState.query, false);
  }
});

renderHistory();
loadHomeVideos("trending", true);
loadShortsVideos("viral", true);
loadSubsVideos("songs");
