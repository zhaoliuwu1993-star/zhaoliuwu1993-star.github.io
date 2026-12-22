(() => {
  const groups = Array.isArray(window.SONG_GROUPS) ? window.SONG_GROUPS : [];
  const allSongs = groups.flatMap(group => group.songs.map(song => ({ ...song, category: group.name })));
  const state = { category: "全部", query: "" };

  const categoryNav = document.querySelector("#categoryNav");
  const searchInput = document.querySelector("#searchInput");
  const clearSearch = document.querySelector("#clearSearch");
  const songList = document.querySelector("#songList");
  const resultLabel = document.querySelector("#resultLabel");
  const emptyState = document.querySelector("#emptyState");
  const toast = document.querySelector("#toast");
  const voiceCard = document.querySelector("#voiceCard");
  const voiceAudio = document.querySelector("#voiceAudio");
  const waveform = document.querySelector("#waveform");
  const voiceCurrent = document.querySelector("#voiceCurrent");
  const voiceDuration = document.querySelector("#voiceDuration");
  let toastTimer;

  const peaks = [9,24,37,27,26,30,34,38,22,18,25,33,41,30,34,33,8,34,33,41,36,39,34,40,37,51,46,42,42,33,37,29,10,28,35,38,34,25,27,16,17,21,24,25,26,23,23,12,20,31,32,25,25,33,33,36,35,45,38,41,41,40,29,30];
  waveform.innerHTML = peaks.map(value => `<i class="wave-bar" style="height:${Math.max(10, value * 1.65)}%"></i>`).join("");
  const waveBars = [...waveform.querySelectorAll(".wave-bar")];

  const categories = [{ name: "全部", count: allSongs.length }, ...groups.map(group => ({
    name: group.name,
    count: group.songs.length
  }))];

  categoryNav.innerHTML = categories.map((item, index) => `
    <button class="category${index === 0 ? " active" : ""}" type="button" data-category="${escapeHtml(item.name)}">
      ${escapeHtml(item.name)} <span>${item.count}</span>
    </button>
  `).join("");

  function escapeHtml(value) {
    return String(value)
      .replaceAll("&", "&amp;")
      .replaceAll("<", "&lt;")
      .replaceAll(">", "&gt;")
      .replaceAll('"', "&quot;")
      .replaceAll("'", "&#039;");
  }

  function filteredSongs() {
    const query = state.query.trim().toLocaleLowerCase("zh-CN");
    return allSongs.filter(song => {
      const inCategory = state.category === "全部" || song.category === state.category;
      const matchesQuery = !query || `${song.name} ${song.artist}`.toLocaleLowerCase("zh-CN").includes(query);
      return inCategory && matchesQuery;
    });
  }

  function render() {
    const songs = filteredSongs();
    resultLabel.textContent = state.query
      ? `找到 ${songs.length} 首`
      : state.category === "全部" ? "全部歌曲" : `${state.category} · ${songs.length} 首`;
    emptyState.hidden = songs.length !== 0;
    songList.innerHTML = songs.map((song, index) => `
      <article class="song-row" style="animation-delay:${Math.min(index, 12) * 18}ms">
        <button class="song-copy" type="button" data-song="${escapeHtml(song.name)}" aria-label="复制歌曲 ${escapeHtml(song.name)}">
          ${escapeHtml(song.name)}
        </button>
        <span class="artist">${escapeHtml(song.artist || "—")}</span>
      </article>
    `).join("");
  }

  function showToast(message) {
    clearTimeout(toastTimer);
    toast.textContent = message;
    toast.classList.add("show");
    toastTimer = setTimeout(() => toast.classList.remove("show"), 1700);
  }

  function formatTime(seconds) {
    if (!Number.isFinite(seconds)) return "00:00";
    const minutes = Math.floor(seconds / 60);
    const remainder = Math.floor(seconds % 60);
    return `${String(minutes).padStart(2, "0")}:${String(remainder).padStart(2, "0")}`;
  }

  function updateVoiceProgress() {
    const progress = voiceAudio.duration ? voiceAudio.currentTime / voiceAudio.duration : 0;
    voiceCurrent.textContent = formatTime(voiceAudio.currentTime);
    waveBars.forEach((bar, index) => bar.classList.toggle("played", index / waveBars.length <= progress));
  }

  voiceAudio.addEventListener("loadedmetadata", () => {
    voiceDuration.textContent = formatTime(voiceAudio.duration);
    updateVoiceProgress();
  });

  voiceAudio.addEventListener("timeupdate", updateVoiceProgress);
  voiceAudio.addEventListener("play", () => {
    voiceCard.classList.add("playing");
    voiceCard.setAttribute("aria-label", "暂停试音");
    voiceCard.setAttribute("aria-pressed", "true");
  });
  voiceAudio.addEventListener("pause", () => {
    voiceCard.classList.remove("playing");
    voiceCard.setAttribute("aria-label", "播放试音");
    voiceCard.setAttribute("aria-pressed", "false");
  });
  voiceAudio.addEventListener("ended", () => {
    voiceAudio.currentTime = 0;
    updateVoiceProgress();
  });
  voiceAudio.addEventListener("error", () => showToast("音频暂时无法播放"));
  voiceCard.addEventListener("click", () => {
    if (voiceAudio.paused) voiceAudio.play().catch(() => showToast("请再点一次播放"));
    else voiceAudio.pause();
  });

  categoryNav.addEventListener("click", event => {
    const button = event.target.closest("[data-category]");
    if (!button) return;
    state.category = button.dataset.category;
    categoryNav.querySelectorAll(".category").forEach(item => item.classList.toggle("active", item === button));
    render();
  });

  searchInput.addEventListener("input", event => {
    state.query = event.target.value;
    clearSearch.classList.toggle("visible", Boolean(state.query));
    render();
  });

  clearSearch.addEventListener("click", () => {
    searchInput.value = "";
    state.query = "";
    clearSearch.classList.remove("visible");
    searchInput.focus();
    render();
  });

  songList.addEventListener("click", async event => {
    const button = event.target.closest("[data-song]");
    if (!button) return;
    const name = button.dataset.song;
    try {
      await navigator.clipboard.writeText(name);
      showToast(`已复制《${name}》`);
    } catch {
      showToast(`歌名：${name}`);
    }
  });

  render();
})();
