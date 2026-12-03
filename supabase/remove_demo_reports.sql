delete from public.items as item
using (
  values
    ('MacBook Air 13”', 'found', 'Electronics', 'North Library · 2nd floor', 'Silver MacBook Air in a navy sleeve, found beside the group study tables. A small constellation sticker is on the lid.', array['silver', 'laptop', 'sleeve', 'sticker']::text[]),
    ('Canvas tote with sketchbook', 'lost', 'Bags', 'Arts Building · Studio 204', 'Natural canvas tote with a green leaf print. There is a black sketchbook and a set of charcoal pencils inside.', array['canvas', 'tote', 'bag', 'sketchbook']::text[]),
    ('Blue Hydro Flask', 'found', 'Personal items', 'West Gym · Main court', 'Cobalt blue insulated bottle with a few small white decals. Found on the bleachers after the afternoon game.', array['blue', 'bottle', 'water', 'hydro flask']::text[]),
    ('Silver keyring & keys', 'lost', 'Keys', 'Student Center · Café', 'Three silver keys on a round keyring with a small orange enamel sun charm. Possibly left near the café windows.', array['keys', 'keyring', 'orange', 'sun']::text[]),
    ('Wireless earbuds case', 'found', 'Electronics', 'Science Hall · Room 118', 'White wireless earbuds case, no earbuds inside. Found on a desk after the 11 AM lecture.', array['white', 'earbuds', 'case', 'headphones']::text[]),
    ('Green varsity jacket', 'lost', 'Clothing', 'East Quad · Lecture Theatre', 'Forest green varsity jacket with cream sleeves. Has a name tag inside the left pocket.', array['green', 'jacket', 'varsity', 'clothing']::text[]),
    ('Calculus notebook', 'lost', 'Books & notes', 'Engineering Block · Lab 3', 'Blue spiral-bound notebook with handwritten calculus notes and a few folded lecture printouts.', array['blue', 'notebook', 'book', 'notes']::text[]),
    ('Orange sun keyring with keys', 'found', 'Keys', 'Student Center · Café counter', 'Three silver keys on a round metal keyring with a small orange enamel sun charm. Handed in at the café counter.', array['keys', 'keyring', 'orange', 'sun']::text[])
) as demo(title, type, category, location, description, tags)
where item.owner_id is null
  and item.title = demo.title
  and item.type = demo.type
  and item.category = demo.category
  and item.location = demo.location
  and item.description = demo.description
  and item.tags = demo.tags
returning item.id, item.title;
