export type HostClub = {
  id: string
  name: string
  shortName: string
  logoSrc: string
  width: number
  height: number
}

/** Published host clubs for The SOVEREIGN Summit. Logos are 1600×400 transparent PNGs. */
export const hostClubs: HostClub[] = [
  {
    id: "aundh-smartcity",
    name: "Rotaract Club of Aundh Smartcity",
    shortName: "Aundh Smartcity",
    logoSrc: "/images/host-clubs/aundh-smartcity.png",
    width: 1600,
    height: 400,
  },
  {
    id: "nigdi-pune",
    name: "Rotaract Club of Nigdi-Pune",
    shortName: "Nigdi-Pune",
    logoSrc: "/images/host-clubs/nigdi-pune.png",
    width: 1600,
    height: 400,
  },
  {
    id: "bavdhan-pioneers",
    name: "Rotaract Club of Bavdhan Pioneers",
    shortName: "Bavdhan Pioneers",
    logoSrc: "/images/host-clubs/bavdhan-pioneers.png",
    width: 1600,
    height: 400,
  },
  {
    id: "dimbha-institute",
    name: "Rotaract Club of DIMBHA Institute",
    shortName: "DIMBHA Institute",
    logoSrc: "/images/host-clubs/dimbha-institute.png",
    width: 1600,
    height: 400,
  },
]

export const hostClubsLabel = hostClubs.map((club) => club.name).join("; ")
