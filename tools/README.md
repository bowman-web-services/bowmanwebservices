# BWS Tools & Skills

Reusable Cowork/Claude skills for Bowman Web Services projects.

## image-factory/
Stock photo fetcher + branded overlay generator. Uses Unsplash + Pexels APIs (free).
See `image-factory/SKILL.md` for full usage docs.

### Quick Install in Cowork
```bash
# Copy from this repo into the Cowork skills directory:
mkdir -p /mnt/skills/user/image-factory/scripts
cp tools/image-factory/SKILL.md /mnt/skills/user/image-factory/
cp tools/image-factory/scripts/image_factory.py /mnt/skills/user/image-factory/scripts/
pip install Pillow --break-system-packages
```
