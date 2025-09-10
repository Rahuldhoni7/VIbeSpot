package vibespot.vibespot;

import com.mpatric.mp3agic.ID3v1;
import com.mpatric.mp3agic.ID3v2;
import com.mpatric.mp3agic.Mp3File;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.nio.file.*;
import java.util.ArrayList;
import java.util.List;

@RestController
@RequestMapping("/api/songs")
@CrossOrigin(origins = "*")
public class SongController {

    private final FileStorageService fileStorageService;

    public SongController(FileStorageService fileStorageService) {
        this.fileStorageService = fileStorageService;
    }

    @GetMapping
    public List<Song> getAllSongs() {
        try {
            Path uploadDir = fileStorageService.getUploadDir();
            System.out.println("Looking for files in: " + uploadDir.toString());
            return loadSongs("", uploadDir);
        } catch (IOException e) {
            e.printStackTrace();
            return new ArrayList<>();
        }
    }

    @GetMapping("/search")
    public List<Song> searchSongs(@RequestParam String query) {
        try {
            Path uploadDir = fileStorageService.getUploadDir();
            return loadSongs(query, uploadDir);
        } catch (IOException e) {
            e.printStackTrace();
            return new ArrayList<>();
        }
    }

    private List<Song> loadSongs(String query, Path uploadDir) throws IOException {
        List<Song> songs = new ArrayList<>();

        if (!Files.exists(uploadDir)) {
            return songs;
        }

        try (DirectoryStream<Path> stream = Files.newDirectoryStream(uploadDir, "*.mp3")) {
            long id = 1;
            String lowerQuery = query.toLowerCase();

            for (Path path : stream) {
                String fileName = path.getFileName().toString();
                String songName = fileName.replace(".mp3", "");

                if (query.isEmpty() || songName.toLowerCase().contains(lowerQuery)) {

                    String artist = "Unknown Artist";

                    try {
                        Mp3File mp3file = new Mp3File(path.toFile());

                        if (mp3file.hasId3v2Tag()) {
                            ID3v2 id3v2Tag = mp3file.getId3v2Tag();
                            if (id3v2Tag.getArtist() != null && !id3v2Tag.getArtist().trim().isEmpty()) {
                                artist = id3v2Tag.getArtist();
                            }
                        } else if (mp3file.hasId3v1Tag()) {
                            ID3v1 id3v1Tag = mp3file.getId3v1Tag();
                            if (id3v1Tag.getArtist() != null && !id3v1Tag.getArtist().trim().isEmpty()) {
                                artist = id3v1Tag.getArtist();
                            }
                        }
                    } catch (Exception e) {
                        System.err.println("Failed to read MP3 tags for " + fileName + ": " + e.getMessage());
                    }

                    // Check if cover image exists (same name + .jpg)
                    String coverFileName = songName + ".jpg";
                    Path coverPath = uploadDir.resolve(coverFileName);
                    String coverUrl = Files.exists(coverPath) ? "/uploads/" + coverFileName : "/images/default-cover.jpg";

                    songs.add(new Song(
                            id++,
                            songName,
                            artist,
                            coverUrl,
                            "/uploads/" + fileName
                    ));
                }
            }
        }
        return songs;
    }

    @PostMapping("/upload")
    public String uploadSong(@RequestParam("file") MultipartFile file) {
        try {
            if (file.isEmpty()) {
                return "File is empty";
            }

            String originalFileName = file.getOriginalFilename();

            if (originalFileName == null) {
                return "Invalid file";
            }

            String lowerFileName = originalFileName.toLowerCase();

            if (!(lowerFileName.endsWith(".mp3") || lowerFileName.endsWith(".jpg") || lowerFileName.endsWith(".jpeg") || lowerFileName.endsWith(".png"))) {
                return "Only .mp3 for audio or .jpg/.jpeg/.png for cover images are allowed";
            }

            String fileName = fileStorageService.storeFile(file);
            return "File uploaded successfully: " + fileName;

        } catch (IOException e) {
            e.printStackTrace();
            return "File upload failed: " + e.getMessage();
        }
    }
}
