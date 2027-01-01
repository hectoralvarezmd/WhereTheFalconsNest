// Where the Falcons Nest - modular slide presentation behavior

document.addEventListener("DOMContentLoaded", () => {
  const scrollContainer = document.querySelector(".scroll-container");
  const slides = Array.from(document.querySelectorAll(".slide-frame"));
  const currentSlideText = document.getElementById("current-slide");
  const slideCounter = document.querySelector(".slide-counter");
  const videos = Array.from(document.querySelectorAll(".story-video"));
  let dependencies = {};

  const applyDependencies = () => {
    if (dependencies.site) {
      document.title = dependencies.site.title || document.title;
      const description = document.querySelector('meta[name="description"]');
      if (description) description.content = dependencies.site.description || description.content;
      const canonical = document.querySelector('link[rel="canonical"]');
      if (canonical && dependencies.site.url) canonical.href = dependencies.site.url;
    }

    document.querySelectorAll("[data-copy]").forEach((element) => {
      const value = element.dataset.copy
        .split(".")
        .reduce((current, key) => current?.[key], dependencies.copy);
      if (value !== undefined) element.textContent = value;
    });

    const mediaLinks = document.getElementById("media-links");
    const mediaItems = dependencies.copy?.media_modal?.media;
    if (mediaLinks && Array.isArray(mediaItems)) {
      mediaLinks.replaceChildren();

      mediaItems.forEach((item) => {
        if (!item?.title || !item?.url) return;

        const link = document.createElement("a");
        link.className = "media-item";
        link.href = item.url;
        link.target = "_blank";
        link.rel = "noopener noreferrer";

        if (item.icon) {
          const icon = document.createElement("img");
          icon.className = "media-item__icon";
          icon.src = item.icon;
          icon.alt = item.iconAlt || "";
          link.append(icon);
        }

        const title = document.createElement("span");
        title.className = "media-item__title";
        title.textContent = item.title;
        link.append(title);
        mediaLinks.append(link);
      });
    }

    document.querySelectorAll("[data-amazon-link]").forEach((link) => {
      if (dependencies.amazon?.url) link.href = dependencies.amazon.url;
    });

    Object.entries(dependencies.videos || {}).forEach(([id, videoConfig]) => {
      const video = document.getElementById(id);
      if (!video) return;

      const status = document.getElementById(`${id}-status`);
      if (status) status.hidden = Boolean(videoConfig.src);

      if (videoConfig.label) video.setAttribute("aria-label", videoConfig.label);
      if (videoConfig.poster) video.poster = videoConfig.poster;

      if (videoConfig.src) {
        let source = video.querySelector("source");
        if (!source) {
          source = document.createElement("source");
          video.appendChild(source);
        }
        if (source.getAttribute("src") !== videoConfig.src) {
          source.src = videoConfig.src;
          const extension = videoConfig.src.split("?")[0].split(".").pop()?.toLowerCase();
          const mediaTypes = {
            mp4: "video/mp4",
            m4v: "video/mp4",
            mov: "video/quicktime",
            webm: "video/webm",
            ogv: "video/ogg"
          };
          source.type = videoConfig.type || mediaTypes[extension] || "";
          video.load();
        }

        video.addEventListener("error", () => {
          const status = document.getElementById(`${id}-status`);
          if (status) {
            status.hidden = false;
            const slideKey = id === "video-1" ? "slide3" : id === "video-2" ? "slide4" : "slide5";
            status.textContent = dependencies.copy?.[slideKey]?.fallback || "Video unavailable.";
          }
        }, { once: true });

        video.addEventListener("loadeddata", () => {
          const status = document.getElementById(`${id}-status`);
          if (status) status.hidden = true;
        }, { once: true });
      }
    });

    if (dependencies.contact) {
      const subject = encodeURIComponent(dependencies.contact.subject || "");
      const mailto = `mailto:${dependencies.contact.email || ""}?subject=${subject}`;

      document.querySelectorAll("[data-open-contact]").forEach((button) => {
        button.dataset.contactUrl = mailto;
      });

      const modalEmail = document.querySelector(".modal-email");
      if (modalEmail) modalEmail.href = mailto;
    }
  };

  applyDependencies();

  // Load creator-editable configuration without delaying the media or observer setup.
  const loadDependencies = async () => {
    try {
      const response = await fetch("dependencies.json", { cache: "no-store" });
      if (!response.ok) throw new Error(`Could not load dependencies.json (${response.status})`);
      dependencies = await response.json();
      applyDependencies();
    } catch (error) {
      console.warn("Using HTML fallbacks; dependencies.json could not be loaded.", error);
    }
  };

  loadDependencies();

  // Update the persistent HUD as a slide becomes the active view.
  const slideObserver = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;

        const slideNumber = entry.target.dataset.slide;
        if (slideNumber) {
          currentSlideText.textContent = slideNumber.padStart(2, "0");
          targetIndex = Number(slideNumber) - 1;
        }
      });
    },
    {
      root: scrollContainer,
      threshold: 0.6
    }
  );

  slides.forEach((slide) => slideObserver.observe(slide));

  // Reusable video controller:
  // - Uses the browser/device volume instead of forcing an element volume.
  // - Keeps exactly one slide video active at any time.
  // - Waits for playable media, then starts automatically.
  // Browsers require a muted initial autoplay; the first user gesture unmutes
  // the active video without changing OS/device volume or mute state.
  let mediaGestureUnlocked = false;
  const waitingForPlayableMedia = new WeakSet();

  const videoController = {
    pauseVideo(video) {
      if (!video) return;
      video.pause();
    },

    pauseAllVideos(exceptVideo = null) {
      videos.forEach((video) => {
        if (video !== exceptVideo) this.pauseVideo(video);
      });
    },

    playVideo(video) {
      if (!video) return;

      // Before browser media activation, playback must remain muted.
      // After the first gesture, unlock only this page's element mute state.
      video.muted = !mediaGestureUnlocked;
      video.defaultMuted = !mediaGestureUnlocked;

      const startPlayback = () => {
        if (!video.isConnected) return;

        // Keep exactly one slide video active at a time.
        this.pauseAllVideos(video);
        const playPromise = video.play();
        if (playPromise !== undefined) {
          playPromise.catch((error) => {
            // A navigation or re-entry may abort a play request; do not report
            // that normal race as a media failure.
            if (error.name === "AbortError") return;

            // A browser-policy rejection is expected before the first gesture.
            // The gesture handler below retries playback with activation.
            if (error.name === "NotAllowedError") return;

            console.warn("Video could not start:", video.id, error);
          });
        }
      };

      // Calling play() immediately allows the browser to use buffered media.
      // The canplay listener is a fallback for media that is not ready yet.
      startPlayback();

      if (video.readyState < HTMLMediaElement.HAVE_FUTURE_DATA &&
          !waitingForPlayableMedia.has(video)) {
        waitingForPlayableMedia.add(video);
        video.addEventListener("canplay", () => {
          waitingForPlayableMedia.delete(video);
          startPlayback();
        }, { once: true });
      }
    },

    stopVideoAtSlideExit(slide) {
      const video = slide?.querySelector("video");
      if (!video) return;
      this.pauseVideo(video);
      video.currentTime = 0;
    },

    replayVideo(video) {
      if (!video) return;
      // A Replay click is itself a trusted browser user gesture, so unlock
      // audible playback and clear the element's initial muted state.
      mediaGestureUnlocked = true;
      video.currentTime = 0;
      video.muted = false;
      video.defaultMuted = false;
      this.playVideo(video);
    }
  };

  // The observer identifies the real active slide and drives all video state.
  // threshold: 0.6 prevents slides that are only partially visible from starting.
  const videoObserver = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        const video = entry.target.querySelector("video");
        if (!video) return;

        if (entry.isIntersecting) {
          videoController.playVideo(video);
        } else {
          videoController.stopVideoAtSlideExit(entry.target);
        }
      });
    },
    {
      root: scrollContainer,
      threshold: 0.6
    }
  );

  // Observe only slides containing videos; this keeps the system modular.
  slides.forEach((slide) => {
    if (slide.querySelector("video")) videoObserver.observe(slide);
  });

  // Browsers such as Chrome and Safari block audible programmatic play before
  // a user action. This first-action handler legally unlocks the active video;
  // it does not change the user's system volume or device mute setting.
  const unlockMediaOnUserGesture = () => {
    if (mediaGestureUnlocked) return;
    mediaGestureUnlocked = true;

    // Prefer the visible slide closest to the viewport top rather than relying
    // on whether an IntersectionObserver callback has run after smooth scroll.
    const activeSlide = slides.reduce((closest, slide) => {
      const rect = slide.getBoundingClientRect();
      if (rect.bottom <= 0 || rect.top >= window.innerHeight) return closest;
      if (!closest) return slide;

      const closestRect = closest.getBoundingClientRect();
      return Math.abs(rect.top) < Math.abs(closestRect.top) ? slide : closest;
    }, null);

    const activeVideo = activeSlide?.querySelector("video");
    if (activeVideo) {
      activeVideo.muted = false;
      activeVideo.defaultMuted = false;
      videoController.playVideo(activeVideo);
    } else {
      videos.forEach((video) => {
        video.muted = false;
        video.defaultMuted = false;
      });
    }

    ["pointerdown", "keydown", "touchstart", "wheel"].forEach((eventName) => {
      document.removeEventListener(eventName, unlockMediaOnUserGesture);
    });
  };

  ["pointerdown", "keydown", "touchstart", "wheel"].forEach((eventName) => {
    document.addEventListener(eventName, unlockMediaOnUserGesture, { passive: true, once: true });
  });

  // Replay controls reuse the same controller for consistent state.
  document.querySelectorAll("[data-replay-target]").forEach((button) => {
    button.addEventListener("click", () => {
      const video = document.getElementById(button.dataset.replayTarget);
      videoController.replayVideo(video);
    });
  });

  // Smooth navigation helpers for enter and back-to-top actions.
  document.querySelectorAll("[data-scroll-target]").forEach((button) => {
    button.addEventListener("click", () => {
      const target = document.getElementById(button.dataset.scrollTarget);
      if (target) {
        target.scrollIntoView({ behavior: "smooth", block: "start" });
      }
    });
  });

  // One gesture or key press advances exactly one slide. Wheel bursts and
  // momentum events are locked together so a hard scroll cannot skip frames.
  let targetIndex = 0;
  let navigationLocked = false;
  let navigationTimer = null;

  const getActiveIndex = () => {
    const frameHeight = scrollContainer.clientHeight || window.innerHeight;
    return Math.max(0, Math.min(slides.length - 1, Math.round(scrollContainer.scrollTop / frameHeight)));
  };

  const transitionTo = (nextIndex) => {
    if (navigationLocked) return;

    const boundedIndex = Math.max(0, Math.min(slides.length - 1, nextIndex));
    if (boundedIndex === targetIndex) return;

    navigationLocked = true;
    targetIndex = boundedIndex;
    slides[boundedIndex].scrollIntoView({ behavior: "smooth", block: "start" });

    window.clearTimeout(navigationTimer);
    navigationTimer = window.setTimeout(() => {
      navigationLocked = false;
    }, dependencies.scroll?.transitionLockMs || 1200);
  };

  const slideJumpMenu = document.getElementById("slide-jump-menu");
  slides.forEach((slide, index) => {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "slide-jump-button";
    button.textContent = `Slide ${String(index + 1).padStart(2, "0")}`;
    button.addEventListener("click", () => {
      slideCounter.open = false;
      transitionTo(index);
    });
    slideJumpMenu?.append(button);
  });

  document.addEventListener("click", (event) => {
    if (slideCounter?.open && !slideCounter.contains(event.target)) {
      slideCounter.open = false;
    }
  });

  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && slideCounter?.open) {
      slideCounter.open = false;
      slideCounter.querySelector("summary")?.focus();
    }
  });

  scrollContainer.addEventListener("wheel", (event) => {
    event.preventDefault();
    if (event.deltaY === 0 || document.querySelector("dialog[open]")) return;

    // The browser reports one physical wheel gesture as many wheel events.
    // Every event restarts the lock, so momentum cannot become a second move.
    window.clearTimeout(navigationTimer);
    navigationTimer = window.setTimeout(() => {
      navigationLocked = false;
    }, 220);

    transitionTo(targetIndex + (event.deltaY > 0 ? 1 : -1));
  }, { passive: false });

  document.addEventListener("keydown", (event) => {
    if (document.querySelector("dialog[open]")) return;

    if (["ArrowDown", "PageDown", " "].includes(event.key)) {
      event.preventDefault();
      transitionTo(getActiveIndex() + 1);
    } else if (["ArrowUp", "PageUp"].includes(event.key)) {
      event.preventDefault();
      transitionTo(getActiveIndex() - 1);
    } else if (event.key === "Home") {
      event.preventDefault();
      transitionTo(0);
    } else if (event.key === "End") {
      event.preventDefault();
      transitionTo(slides.length - 1);
    }
  });

  let touchStartY = null;
  scrollContainer.addEventListener("touchstart", (event) => {
    touchStartY = event.changedTouches[0]?.clientY ?? null;
  }, { passive: true });

  scrollContainer.addEventListener("touchmove", (event) => {
    event.preventDefault();
  }, { passive: false });

  scrollContainer.addEventListener("touchend", (event) => {
    if (touchStartY === null) return;

    const touchEndY = event.changedTouches[0]?.clientY ?? touchStartY;
    const distance = touchStartY - touchEndY;
    const threshold = dependencies.scroll?.touchSwipeThreshold || 40;
    touchStartY = null;

    if (Math.abs(distance) >= threshold) {
      transitionTo(getActiveIndex() + (distance > 0 ? 1 : -1));
    }
  }, { passive: true });

  // Keep video state predictable when the document visibility changes.
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) {
      // Pause all media while the tab is hidden to prevent background playback.
      videoController.pauseAllVideos();
      return;
    }

    // Resume only the video on the slide nearest to the viewport top.
    const activeSlide = slides.find((slide) => {
      const rect = slide.getBoundingClientRect();
      return rect.top >= -2 && rect.top < window.innerHeight * 0.5;
    });
    const activeVideo = activeSlide?.querySelector("video");
    if (activeVideo) videoController.playVideo(activeVideo);
  });

  // Contact modal behavior.
  const contactModal = document.getElementById("contact-modal");

  document.querySelectorAll("[data-open-contact]").forEach((button) => {
    button.addEventListener("click", () => {
      if (typeof contactModal?.showModal === "function") {
        contactModal.showModal();
      } else {
        window.location.href = button.dataset.contactUrl || "mailto:aacadiz.author@gmail.com";
      }
    });
  });

  if (contactModal) {
    contactModal.addEventListener("click", (event) => {
      if (event.target === contactModal) {
        contactModal.close();
      }
    });
  }

  // Media coverage modal behavior.
  const mediaModal = document.getElementById("media-modal");

  document.querySelectorAll("[data-open-media]").forEach((button) => {
    button.addEventListener("click", () => {
      if (typeof mediaModal?.showModal === "function") {
        mediaModal.showModal();
      }
    });
  });

  if (mediaModal) {
    mediaModal.addEventListener("click", (event) => {
      if (event.target === mediaModal) {
        mediaModal.close();
      }
    });
  }

});