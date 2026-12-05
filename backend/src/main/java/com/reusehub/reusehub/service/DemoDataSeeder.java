package com.reusehub.reusehub.service;

import com.reusehub.reusehub.model.Item;
import com.reusehub.reusehub.model.User;
import com.reusehub.reusehub.repository.ItemRepository;
import com.reusehub.reusehub.repository.UserRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.boot.CommandLineRunner;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.core.annotation.Order;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;

import java.time.Instant;
import java.time.temporal.ChronoUnit;

/**
 * Fills an EMPTY database with 3 demo users and 12 listings so the site looks alive
 * during a viva or demo. Enable with SEED_DEMO=true. Demo password: Demo@1234
 */
@Component
@Order(10)
@ConditionalOnProperty(name = "app.seed-demo", havingValue = "true")
public class DemoDataSeeder implements CommandLineRunner {

    private static final Logger log = LoggerFactory.getLogger(DemoDataSeeder.class);

    private final UserRepository users;
    private final ItemRepository items;
    private final PasswordEncoder encoder;

    public DemoDataSeeder(UserRepository users, ItemRepository items, PasswordEncoder encoder) {
        this.users = users;
        this.items = items;
        this.encoder = encoder;
    }

    @Override
    public void run(String... args) {
        if (users.count() > 0) {
            log.info("Demo data skipped: database already has users");
            return;
        }
        User asha = user("Asha Rao", "asha@demo.reusehub.app", "Christ University", "Koramangala, Bengaluru");
        User ravi = user("Ravi Kumar", "ravi@demo.reusehub.app", "PES University", "Jayanagar, Bengaluru");
        User meera = user("Meera Nair", "meera@demo.reusehub.app", "RV College of Engineering", "Indiranagar, Bengaluru");

        item(asha, "Engineering Mathematics textbook", "Kreyszig, 10th edition. Clean pages, no highlighting.", "Books", "Good", "DONATE", "Koramangala, Bengaluru", 12.9352, 77.6245, 1, 0);
        item(asha, "Study desk with drawer", "Wooden desk 120x60cm. Small scratch on one corner.", "Furniture", "Good", "SELL", "Koramangala, Bengaluru", 12.9352, 77.6245, 2, 1800);
        item(asha, "Scientific calculator Casio fx-991", "Works perfectly. Includes cover.", "Stationery", "Like New", "EXCHANGE", "HSR Layout, Bengaluru", 12.9116, 77.6389, 3, 0);
        item(ravi, "Bluetooth headphones", "Over-ear, 20h battery. Left cushion slightly worn.", "Electronics", "Fair", "SELL", "Jayanagar, Bengaluru", 12.9250, 77.5938, 4, 900);
        item(ravi, "Data Structures in Java", "Great reference for semester 3 and 4.", "Books", "Like New", "DONATE", "Jayanagar, Bengaluru", 12.9250, 77.5938, 5, 0);
        item(ravi, "Badminton racket pair", "Two rackets and 3 shuttlecocks.", "Sports", "Good", "EXCHANGE", "Jayanagar, Bengaluru", 12.9250, 77.5938, 6, 0);
        item(meera, "Winter jacket (size M)", "Warm, worn two winters. Zip works fine.", "Clothing", "Good", "DONATE", "Indiranagar, Bengaluru", 12.9784, 77.6408, 7, 0);
        item(meera, "Induction cooktop", "1800W, 4 preset modes. Fully working.", "Kitchen", "Like New", "SELL", "Indiranagar, Bengaluru", 12.9784, 77.6408, 8, 1500);
        item(meera, "Office chair", "Ergonomic, adjustable height.", "Furniture", "Good", "DONATE", "Whitefield, Bengaluru", 12.9698, 77.7500, 9, 0);
        item(meera, "Board games bundle", "Ludo, chess, carrom coins and cards.", "Toys", "Good", "EXCHANGE", "Whitefield, Bengaluru", 12.9698, 77.7500, 10, 0);
        item(asha, "Table lamp", "LED, 3 brightness levels.", "Electronics", "Like New", "DONATE", "Electronic City, Bengaluru", 12.8452, 77.6602, 11, 0);
        item(ravi, "Backpack 30L", "Water resistant, laptop sleeve inside.", "Accessories", "Good", "SELL", "Jayanagar, Bengaluru", 12.9250, 77.5938, 12, 600);
        log.info("Demo data created. Log in with asha@demo.reusehub.app / Demo@1234");
    }

    private User user(String name, String email, String college, String location) {
        User u = new User();
        u.setName(name);
        u.setEmail(email);
        u.setPassword(encoder.encode("Demo@1234"));
        u.setCollege(college);
        u.setLocation(location);
        u.setRole("USER");
        u.setCreatedAt(Instant.now());
        return users.save(u);
    }

    private void item(User owner, String name, String description, String category, String condition, String type,
                      String location, double lat, double lng, int daysAgo, int price) {
        Item i = new Item();
        i.setUser(owner);
        i.setName(name);
        i.setDescription(description);
        i.setCategory(category);
        i.setItemCondition(condition);
        i.setType(type);
        i.setStatus(Item.AVAILABLE);
        i.setLocation(location);
        i.setLatitude(lat);
        i.setLongitude(lng);
        if ("SELL".equals(type)) {
            i.setPrice(price);
        }
        i.setCreatedAt(Instant.now().minus(daysAgo, ChronoUnit.DAYS));
        items.save(i);
    }
}
