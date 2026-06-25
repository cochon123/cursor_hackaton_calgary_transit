# Academic & Industry References — Transit Network Design

## Foundational reviews

1. **Transit network design and scheduling: A global review**
   - Guihaire & Hao (2008)
   - https://www.semanticscholar.org/paper/Transit-network-design-and-scheduling%3A-A-global-Guihaire-Hao/7d3205d0609a2c9b3a50f2cd7d154cd53d5e9837
   - Covers strategic (network design) vs tactical (scheduling) planning

2. **Innovative GTFS Data Application for Transit Network Analysis Using a Graph-Oriented Method**
   - Journal of Public Transportation (2016)
   - https://www.researchgate.net/publication/310446593_Innovative_GTFS_Data_Application_for_Transit_Network_Analysis_Using_a_Graph-Oriented_Method
   - Directly relevant: GTFS → graph metrics for network characterization

## Route optimization

3. **Optimal Route Network Design for Transit Systems**
   - Partha / IIT Kanpur course notes
   - https://home.iitk.ac.in/~partha/eng-opt02
   - Classic formulation: route set + frequency optimization

4. **Approximate multi-objective optimization for integrated bus route design and service frequency setting**
   - Transport Research Part B (2022), cited in Liang et al. (2024)
   - https://www.mdpi.com/2079-8954/12/12/550
   - Modern multi-objective bus network layout planning

5. **Layout Planning of a Basic Public Transit Network**
   - Liang et al., Systems (2024)
   - https://www.mdpi.com/2079-8954/12/12/550

## Routing algorithms (for accessibility analysis)

6. **RAPTOR: Round-Based Public Transit Routing**
   - Delling, Pajor, Werneck (Microsoft Research, 2012)
   - https://www.microsoft.com/en-us/research/wp-content/uploads/2012/01/raptor_alenex.pdf
   - Basis for Ferrobus and many modern engines

7. **Round-Based Public Transit Routing with Unrestricted Transfer**
   - Conway, Byrd, van der Linden (2017) — rRAPTOR for time ranges
   - Used in Conveyal R5 for realistic accessibility

## Accessibility & equity

8. **The Methods behind the Maps: Measuring Transit Accessibility**
   - Conveyal / accessibility practice guide
   - https://www.conveyal.com/learn

9. **Bus Network Redesigns in the Modern Age**
   - Eno Center for Transportation
   - https://enotrans.org/article/bus-network-redesigns-in-the-modern-age-how-u-s-transit-agencies-adapt-to-evolving-travel
   - Industry context: frequency vs coverage tradeoffs

## GTFS as analysis substrate

10. **General Transit Feed Specification Reference**
    - https://gtfs.org/documentation/schedule/reference/
    - Canonical schema for agent export/import

11. **GTFS-Flex (demand-responsive extension)**
    - https://gtfs.org/community/extensions/flex/
    - Future: Calgary on-demand / community bus services

## Metrics agents should compute

| Metric | Source data | Use |
|--------|-------------|-----|
| Route directness index | shapes + stops | Identify circuitous routes |
| Stop spacing | stops per route | Coverage vs speed tradeoff |
| Service frequency | trips + calendar | Headway maps |
| Network connectivity | graph analysis | Transfer burden |
| Accessibility (jobs/pop within 45 min) | GTFS + OSM + land use | Redesign impact |
| Ridership per route-km | ridership + GTFS | Demand alignment |
