# Catalina Closets website

The finished site is the `site/` folder: plain HTML, CSS and JavaScript, ready for Netlify. Every page keeps its address from the old Wix site.

## Put it online

**Fastest:** go to app.netlify.com/drop and drag the `site` folder onto the page.

**Or connect this repository:** Netlify → Add new site → Import from GitHub → pick this repo and branch. `netlify.toml` already tells Netlify what to publish, so leave the build command empty.

Then, before pointing the domain at it:

1. **Forms:** Netlify → Forms → Enable form detection, then redeploy. Add an email notification so requests reach your inbox. Send yourself one test request.
2. Click through the preview address Netlify gives you.
3. **Domain:** Domain management → add `www.catalinaclosets.com` as the primary domain and follow the DNS steps. Leave your email (MX) records alone, and don't cancel Wix until the new site is live on the domain.
4. In Google Search Console, resubmit `https://www.catalinaclosets.com/sitemap.xml`.

## Change something

Small text edits can be made straight in the files in `site/`. For changes across many pages, edit the source and rebuild:

| What | Where |
|---|---|
| Page copy, titles, descriptions | `build/content.json` |
| Menus, featured photos, image descriptions | `build/data.py` |
| Page layouts | `build/build.py` |
| Look and motion | `site/assets/site.css`, `site/assets/site.js` |

```
python3 build/build.py    # writes the pages into site/  (needs: pip install pillow)
python3 build/check.py    # checks every link, image and heading
```

A rebuild overwrites edits made directly in `site/*.html`, so pick one way of working.

## Brand

`brand/Catalina-Closets-Brand-Guide.pdf` covers logo, color, type, photography and voice. Logo files are in `site/assets/brand/`.
