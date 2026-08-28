# Makefile for assembling the Tirupati Balaji video
# -------------------------------------------------
# Directory layout (you may adjust paths as needed)
ASSETS_DIR := assets
IMG_DIR    := $(ASSETS_DIR)/images
AUD_DIR    := $(ASSETS_DIR)/audio
SUB_DIR    := $(ASSETS_DIR)/subtitles

# Output video
OUTPUT := tirupati_balaji_final.mp4

# List of scenes (in order). Each scene consists of:
#   - an image (PNG/JPG) – full‑screen background
#   - a voice‑over audio file (WAV/MP3) – same duration as the scene
#   - optional subtitle file (SRT) – same basename as the audio
SCENES := \
    01_title \
    02_hook \
    03_act1 \
    04_act2 \
    05_act3 \
    06_act4 \
    07_outro

# -------------------------------------------------
# Helper to build a single scene video segment
define build_scene
$(IMG_DIR)/$(1).jpg
$(AUD_DIR)/$(1).wav
$(SUB_DIR)/$(1).srt
endef

# -------------------------------------------------
# Build each scene as a short video (image + audio + subtitles)
SCENE_VIDEOS := $(addsuffix .mp4,$(SCENES))

$(SCENE_VIDEOS): %.mp4: $(IMG_DIR)/%.jpg $(AUD_DIR)/%.wav $(SUB_DIR)/%.srt
	@echo "Creating $@ …"
	ffmpeg -y -loop 1 -i $< -i $(AUD_DIR)/$*.wav \
		-c:v libx264 -tune stillimage -c:a aac -b:a 192k \
		-shortest -pix_fmt yuv420p -vf "scale=1920:1080" -vf "subtitles=$(SUB_DIR)/$*.srt:force_style='Fontsize=48,PrimaryColour=&HFFFFFF&,OutlineColour=&H0&,Bold=1'" $@

# -------------------------------------------------
# Concatenate all scene videos into the final output
all: $(OUTPUT)

$(OUTPUT): $(SCENE_VIDEOS)
	@echo "Concatenating scenes into $@ …"
	# Create a temporary list file for ffmpeg concat demuxer
	@printf "%s\n" $(foreach f,$^,file '$f') > concat_list.txt
	ffmpeg -y -f concat -safe 0 -i concat_list.txt -c copy $@
	@rm concat_list.txt

clean:
	rm -f $(SCENE_VIDEOS) $(OUTPUT)
