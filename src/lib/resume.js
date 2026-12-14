const asList = (value) => (Array.isArray(value) ? value : [])
const plain = (value) => String(value || '').replace(/<[^>]*>/g, '').trim()

export const filledEducation = (list) =>
  asList(list).filter((item) =>
    [item?.universityName, item?.degree, item?.major, item?.description].some((v) => String(v || '').trim())
  )

export const filledExperience = (list) =>
  asList(list).filter((item) =>
    [item?.title, item?.companyName, plain(item?.workSummery)].some(Boolean)
  )

export const filledSkills = (list) =>
  asList(list).filter((item) => String(item?.name || '').trim())

export const filledCertifications = (list) =>
  asList(list).filter((item) =>
    [item?.name, item?.issuer, item?.credentialId].some((v) => String(v || '').trim())
  )

export const filledProjects = (list) =>
  asList(list).filter((item) =>
    [item?.name, item?.role, item?.url, plain(item?.description)].some(Boolean)
  )

// Referees are a list of people, or the single marker { availableOnRequest: true }.
export const refereesOnRequest = (list) => asList(list).some((item) => item?.availableOnRequest)

export const filledReferees = (list) =>
  asList(list).filter((item) =>
    !item?.availableOnRequest
    && [item?.name, item?.position, item?.organization, item?.phone, item?.email].some((v) => String(v || '').trim())
  )

export const filledMemberships = (list) =>
  asList(list).filter((item) =>
    [item?.organization, item?.membershipType, item?.memberId].some((v) => String(v || '').trim())
  )

export const filledHobbies = (list) =>
  asList(list)
    .map((item) => (typeof item === 'string' ? { name: item } : item))
    .filter((item) => String(item?.name || '').trim())

export function normalizeResume(resume = {}) {
  const source = resume || {}
  const { Experience, ...rest } = source
  const experience = rest.experience ?? Experience ?? []

  return {
    ...rest,
    experience: asList(experience),
    education: asList(rest.education),
    skills: asList(rest.skills),
    certifications: asList(rest.certifications),
    projects: asList(rest.projects),
    referees: asList(rest.referees),
    memberships: asList(rest.memberships),
    hobbies: asList(rest.hobbies),
    summery: rest.summery ?? rest.summary ?? '',
    template: rest.template || 'classic',
  }
}
