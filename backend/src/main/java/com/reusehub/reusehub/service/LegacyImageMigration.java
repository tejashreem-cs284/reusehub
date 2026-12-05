package com.reusehub.reusehub.service;

import com.reusehub.reusehub.model.ItemImage;
import com.reusehub.reusehub.repository.ItemImageRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.boot.CommandLineRunner;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Component;

import java.util.Base64;
import java.util.List;
import java.util.Map;

/**
 * One-time helper for people upgrading from ReUseHub v1.
 * v1 stored pictures as Base64 text inside items.image_data. This moves them into the
 * item_images table (resized) and clears the old column. If the column does not exist it does nothing.
 */
@Component
public class LegacyImageMigration implements CommandLineRunner {

    private static final Logger log = LoggerFactory.getLogger(LegacyImageMigration.class);

    private final JdbcTemplate jdbc;
    private final ImageService imageService;
    private final ItemImageRepository imageRepository;

    public LegacyImageMigration(JdbcTemplate jdbc, ImageService imageService, ItemImageRepository imageRepository) {
        this.jdbc = jdbc;
        this.imageService = imageService;
        this.imageRepository = imageRepository;
    }

    @Override
    public void run(String... args) {
        try {
            Integer columns = jdbc.queryForObject(
                    "select count(*) from information_schema.columns "
                            + "where table_schema = database() and table_name = 'items' and column_name = 'image_data'",
                    Integer.class);
            if (columns == null || columns == 0) {
                return;
            }

            int migrated = 0;
            while (true) {
                List<Map<String, Object>> rows = jdbc.queryForList(
                        "select id, image_data from items where image_data is not null and image_data <> '' order by id limit 10");
                if (rows.isEmpty()) {
                    break;
                }
                for (Map<String, Object> row : rows) {
                    Long id = ((Number) row.get("id")).longValue();
                    try {
                        String dataUrl = String.valueOf(row.get("image_data"));
                        int comma = dataUrl.indexOf("base64,");
                        String base64 = comma >= 0 ? dataUrl.substring(comma + 7) : dataUrl;
                        ImageService.Processed processed = imageService.process(Base64.getMimeDecoder().decode(base64));

                        ItemImage image = new ItemImage();
                        image.setItemId(id);
                        image.setData(processed.full());
                        image.setThumb(processed.thumb());
                        imageRepository.save(image);
                        jdbc.update("update items set has_image = 1, image_version = ? where id = ?",
                                System.currentTimeMillis(), id);
                        migrated++;
                    } catch (Exception e) {
                        log.warn("Could not migrate picture of item {}: {}", id, e.getMessage());
                    }
                    // clear the old value either way so the loop always makes progress
                    jdbc.update("update items set image_data = null where id = ?", id);
                }
            }
            if (migrated > 0) {
                log.info("Migrated {} legacy item pictures to the item_images table", migrated);
            }
        } catch (Exception e) {
            log.warn("Legacy picture migration skipped: {}", e.getMessage());
        }
    }
}
