# Deep Analysis: Boundary Draw Feature

## 1. Current State Assessment

The current "Draw Boundary" feature is a basic implementation using `Leaflet.Draw`.

### Capabilities:
-   **Creation**: Allows users to draw a single Polygon.
-   **Interaction**: standard Leaflet Draw interactions (Click to add point, double-click to finish).
-   **Integration**: Automatically creates a "Boundary Object" with a negative ID, default name, and empty Level.
-   **UX**: Toggles a "Stop Drawing" button state and provides status bar updates.
-   **Follow-up**: Automatically selects the new boundary for editing in the sidebar.

### 🛑 Critical Deficiencies (The "Why it feels incomplete"):
1.  **NO Vertex Editing**: Once a boundary is drawn, *it is immutable geometrically*. You cannot move points, add nodes, or reshape it. This is a critical usability flaw for mapping work where precision adjustments are constant.
2.  **No Cancellation UX**: While `toggle` stops the mode, there's no explicit "Cancel current shape" button or "Undo last point" instruction visible (though `Leaflet.Draw` supports 'Delete last point' via `Delete` key, it's not advertised).
3.  **No Snapping**: Boundaries often share edges (e.g., District A neighbors District B). There is **no snapping** logic, meaning users will inevitably create gaps or slivers between boundaries.
4.  **No Split/Merge**: You cannot split a large boundary or merge two adjacent ones.
5.  **No Hole Support**: While `admin-boundary-manager.js` has logic to *display* holes (rings), the Draw tool is strictly `L.Draw.Polygon` which creates simple polygons. You cannot cut a hole in a boundary.

## 2. Technical Analysis of `admin-boundary-manager.js`

### A. The Draw Handler
```javascript
this.adminBoundaryDrawHandler = new L.Draw.Polygon(this.map, {
    allowIntersection: false,
    showArea: true,
    // ...
});
```
*   **Issue**: It instantiates a *new* handler every session (singleton pattern implemented correctly though).
*   **Limitation**: It only uses `Polygon`.
*   **Missing**: `L.EditToolbar.Edit` integration. Leaflet Draw comes with an Edit handler, but it is not hooked up to the `adminBoundaryLayer`.

### B. The Creation Flow
```javascript
const boundaryData = {
    id: --this.nextBoundaryId,
    coordinates: layer.getLatLngs(),
    // ...
    layer: layer // The raw layer from L.Draw event
};
this.addBoundary(boundaryData);
```
*   **Bug/Redundancy**: `addBoundary` creates a **NEW** `L.Polygon` (lines 686-697 in manager) and adds it to the layer group. The `layer` passed from `handleBoundaryCreated` (which is the temp draw layer) is technically abandoned/replaced.
*   **Result**: The user draws -> Temp Layer shows -> Temp Layer removed -> New System Layer added. This works for state consistency but disconnects the layer from any "Draw session" edit history.

## 3. Recommended Upgrades (Roadmap)

### Priority 1: Vertex Editing (Critical)
Allow users to click a "Edit Shape" button on a selected boundary to enable vertex handles.
*   **Implementation**: Use `L.Edit.Poly` (part of Leaflet Draw).
*   **Workflow**:
    1.  Select Boundary.
    2.  Click "Edit Geometry" in sidebar.
    3.  Enable `boundary.layer.editing.enable()`.
    4.  On save/deselect, disable editing and update `boundary.coordinates` with new LatLngs.

### Priority 2: Visual Snapping (High)
To avoid gaps between administrative areas.
*   **Implementation**: Use `Leaflet.Snap` (requires external plugin) OR implement simple distance-based snapping to `adminBoundaryLayer` vertices during draw.
*   **Low-Code Alternative**: Just allow intersection and let users overlap, but `allowIntersection: false` is currently set, which is safer for topology but harder to draw perfectly adjacent lines.

### Priority 3: Cancellation & Undo (Medium)
*   **UX Fix**: Add a floating tooltip "Press ESC to cancel, Delete to undo point".

### Priority 4: Topology Tools (Advanced)
*   **Cut Polygon**: Allow drawing a line *through* a polygon to split it into two.
*   **Merge**: Select two boundaries -> Merge.

## 4. Immediate Fix Plan (Refinement)

To maintain the "Deep Analysis" scope without unauthorized code changes, I recommend the user authorizes the implementation of **Priority 1 (Vertex Editing)** immediately, as it changes the feature from "Prototype" to "Usable Tool".

**Proposed Code Change for Vertex Editing:**
1.  Add `Edit Shape` button to the Boundary Card in sidebar.
2.  Add `toggleBoundaryEditMode(id)` function.
3.  On `edit`, enable `layer.editing`.
4.  Bind `edited` event to update the data model.
