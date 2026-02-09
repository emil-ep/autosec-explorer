import React, { useEffect, useRef } from 'react';
import * as d3 from 'd3';
import { Endpoint } from '../types';

interface NetworkGraphProps {
  endpoints: Endpoint[];
}

export const NetworkGraph: React.FC<NetworkGraphProps> = ({ endpoints }) => {
  const svgRef = useRef<SVGSVGElement>(null);

  useEffect(() => {
    if (!svgRef.current || endpoints.length === 0) return;

    const width = svgRef.current.clientWidth;
    const height = svgRef.current.clientHeight;

    const svg = d3.select(svgRef.current);
    svg.selectAll("*").remove(); // Clear previous

    // Prepare data
    // Root node + endpoints
    const nodes = [
      { id: 'root', group: 0, r: 10 },
      ...endpoints.map(e => ({
        id: e.id,
        group: e.type === 'page' ? 1 : 2,
        r: e.riskScore > 70 ? 8 : 5,
        risk: e.riskScore
      }))
    ];

    const links = endpoints.map(e => ({
      source: 'root',
      target: e.id
    }));

    const simulation = d3.forceSimulation(nodes as any)
      .force("link", d3.forceLink(links).id((d: any) => d.id).distance(80))
      .force("charge", d3.forceManyBody().strength(-200))
      .force("center", d3.forceCenter(width / 2, height / 2))
      .force("collide", d3.forceCollide().radius(15));

    const link = svg.append("g")
      .attr("stroke", "#334155")
      .attr("stroke-opacity", 0.6)
      .selectAll("line")
      .data(links)
      .join("line")
      .attr("stroke-width", 1.5);

    const node = svg.append("g")
      .attr("stroke", "#0f172a")
      .attr("stroke-width", 1.5)
      .selectAll("circle")
      .data(nodes)
      .join("circle")
      .attr("r", (d: any) => d.r)
      .attr("fill", (d: any) => {
        if (d.group === 0) return "#fff";
        if (d.risk > 75) return "#ef4444"; // Red
        if (d.risk > 40) return "#f59e0b"; // Amber
        return "#10b981"; // Emerald
      });

    node.append("title")
      .text((d: any) => d.id);

    simulation.on("tick", () => {
      link
        .attr("x1", (d: any) => d.source.x)
        .attr("y1", (d: any) => d.source.y)
        .attr("x2", (d: any) => d.target.x)
        .attr("y2", (d: any) => d.target.y);

      node
        .attr("cx", (d: any) => d.x)
        .attr("cy", (d: any) => d.y);
    });

    return () => {
      simulation.stop();
    };
  }, [endpoints]);

  return (
    <div className="w-full h-64 md:h-96 bg-slate-900 rounded-md border border-slate-800 overflow-hidden relative">
        <div className="absolute top-2 left-2 text-xs text-slate-500 z-10">
            <div className="flex items-center gap-1"><div className="w-2 h-2 rounded-full bg-emerald-500"></div> Low Risk</div>
            <div className="flex items-center gap-1"><div className="w-2 h-2 rounded-full bg-amber-500"></div> Medium Risk</div>
            <div className="flex items-center gap-1"><div className="w-2 h-2 rounded-full bg-red-500"></div> High Risk</div>
        </div>
      <svg ref={svgRef} className="w-full h-full" />
    </div>
  );
};
