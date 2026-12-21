import { test, expect } from "@playwright/test";

const BASE_URL = "http://localhost:3000";

test("Debug: inspect React Flow DOM structure", async ({ page }) => {
  const response = await page.goto(BASE_URL, { waitUntil: "networkidle" });
  console.log("Response status:", response?.status());
  await page.waitForTimeout(5000);

  // Check for React Flow container classes
  const rfInfo = await page.evaluate(() => {
    const wrapper = document.querySelector('[data-testid="rf__wrapper"]');
    const nodesContainer = document.querySelector('.rf__nodes-container');
    const nodes = document.querySelectorAll('.rf__node');
    const reactFlowNodesContainer = document.querySelector('.react-flow__nodes-container');
    const xyflowNodesContainer = document.querySelector('.xyflow__nodes-container');
    const anyDivs = Array.from(document.querySelectorAll('div')).filter(d => 
      d.className && (d.className.includes('flow') || d.className.includes('node') || d.className.includes('graph'))
    );
    return {
      wrapperFound: !!wrapper,
      wrapperClass: wrapper?.className,
      rfNodesContainerFound: !!nodesContainer,
      reactFlowNodesContainerFound: !!reactFlowNodesContainer,
      xyflowNodesContainerFound: !!xyflowNodesContainer,
      nodeCount: nodes.length,
      nodeClasses: Array.from(nodes).slice(0, 3).map(n => n.className),
      otherDivs: anyDivs.slice(0, 10).map(d => d.className),
    };
  });
  console.log("\n=== REACT FLOW DOM DEBUG ===");
  console.log(JSON.stringify(rfInfo, null, 2));

  // Also check the page HTML around the graph area
  const html = await page.content();
  const graphMatch = html.match(/<div[^>]*class="[^"]*graph[^"]*"[^>]*>/i);
  console.log("\n=== Graph-related divs in HTML ===");
  console.log(graphMatch ? graphMatch[0] : "none found");

  await page.screenshot({ path: "test-results/debug-rf-dom.png", fullPage: true });
});
