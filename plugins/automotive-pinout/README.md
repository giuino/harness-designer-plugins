# Automotive connector pinout (prototype)

A read-only Harness Designer plugin that adds a sidebar view for two connectors from the supplied draw.io file: DTM04-8P and DTM06-8P. It shows a simplified vector rear-view drawing, the cavity number and optional function/destination label, and a wire-colour tail for each cavity.

## Try it

1. In Harness Designer, open **Plugins** and choose **Add from file**.
2. Select `automotive-pinout.js`.
3. Ensure the selected connector has a cavity table and its node name, table title, or housing is `DTM04-8P` or `DTM06-8P`.
4. Select the connector node to show the preview in the properties sidebar.

The plugin is read-only. It does not modify the drawing or embed the preview into the exported harness document.

## Notes

- Pin positions were transcribed from the XML coordinates provided in the discussion. The shape is a lightweight SVG redraw, not an exact rendering of every draw.io detail.
- Both diagrams are presented as rear views, as confirmed by the author.
- Color parsing recognizes common English/Italian names, selected DIN abbreviations, hex/RGB values, and slash-separated two-color entries. Unknown colors are shown in gray.
- This is a prototype. Check pin orientation and wire assignments against the connector manufacturer's documentation before relying on it.
