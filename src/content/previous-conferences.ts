export type ConferenceMemory = {
  id: string
  src: string
  title: string
  detail: string
  width: number
  height: number
}

/** Previous district conferences. Jashn excluded. All frames are exact 4:3. */
export const previousConferences: ConferenceMemory[] = [
  {
    id: "aurora-honour-walk",
    src: "/images/previous-conferences/aurora-honour-walk.jpg",
    title: "Aurora",
    detail: "Ceremonial Honour Walk",
    width: 648,
    height: 486,
  },
  {
    id: "aurion-panel",
    src: "/images/previous-conferences/aurion-panel.jpg",
    title: "Aurion",
    detail: "District conference panel",
    width: 712,
    height: 534,
  },
  {
    id: "fellowship-lawn",
    src: "/images/previous-conferences/fellowship-lawn.jpg",
    title: "District fellowship",
    detail: "Clubs gathered outdoors",
    width: 755,
    height: 566,
  },
  {
    id: "g-conference",
    src: "/images/previous-conferences/g-conference.jpg",
    title: "The G Conference",
    detail: "Recognition on stage",
    width: 452,
    height: 339,
  },
  {
    id: "aureya-keynote",
    src: "/images/previous-conferences/aureya-keynote.jpg",
    title: "Aureya",
    detail: "17th Annual District Conference",
    width: 547,
    height: 410,
  },
  {
    id: "aureya-hosts",
    src: "/images/previous-conferences/aureya-hosts.jpg",
    title: "Aureya",
    detail: "Host team on stage",
    width: 699,
    height: 524,
  },
  {
    id: "district-leaders",
    src: "/images/previous-conferences/district-leaders.jpg",
    title: "District leaders",
    detail: "Fellowship beyond the hall",
    width: 544,
    height: 408,
  },
  {
    id: "aureya-gathering",
    src: "/images/previous-conferences/aureya-gathering.jpg",
    title: "Aureya",
    detail: "Delegates and guests",
    width: 800,
    height: 600,
  },
]
