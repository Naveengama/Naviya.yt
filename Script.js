const API_KEY = 'AIzaSyDMuFPu_ecXwx1-dnshIJgFmkSnfLIcmJc';
const BASE_URL = 'https://www.googleapis.com/youtube/v3/search';
const videoGrid = document.querySelector('.video-grid');
async function fetchVideos(query) {
try {
const response = await fetch(${BASE_URL}?part=snippet&maxResults=6&q=${query}&key=${API_KEY});
const data = await response.json();
displayVideos(data.items);
} catch (error) {
console.error('Error fetching data:', error);
}
}
function displayVideos(items) {
if (!items) return;
videoGrid.innerHTML = '';
items.forEach(item => {
if (item.id.kind !== 'youtube#video') return;
const videoId = item.id.videoId;
const title = item.snippet.title;
const videoCard = document.createElement('div');
videoCard.className = 'video-card';
videoCard.innerHTML = <div class="video-thumbnail"> <iframe src="https://www.youtube.com/embed/${videoId}" allowfullscreen></iframe> </div> <div class="video-info"> <span class="video-title">${title}</span> <span class="video-meta">Naviya YT</span> </div>;
videoGrid.appendChild(videoCard);
});
}
document.getElementById('search-input')?.addEventListener('keypress', (e) => {
if (e.key === 'Enter') {
fetchVideos(e.target.value);
}
});
