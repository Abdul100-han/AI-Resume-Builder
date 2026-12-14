/* eslint-disable react/prop-types */
import { filledMemberships } from '@/lib/resume'

function MembershipsPreview({ resumeInfo }) {
  const items = filledMemberships(resumeInfo?.memberships)
  if (!items.length) return null

  return (
    <div className='my-6'>
      <h2 className='cv-section-title text-center font-bold text-sm mb-2' style={{ color: resumeInfo?.themeColor }}>
        Professional Memberships
      </h2>
      <hr style={{ borderColor: resumeInfo?.themeColor }} />
      {items.map((item, index) => (
        <div key={index} className='cv-entry my-3'>
          <h2 className='text-xs flex justify-between gap-2'>
            <span>
              <span className='font-bold' style={{ color: resumeInfo?.themeColor }}>{item.organization}</span>
              {item.membershipType && ` — ${item.membershipType}`}
            </span>
            {item.since && <span className='shrink-0'>Since {item.since}</span>}
          </h2>
          {item.memberId && <p className='text-xs text-slate-600'>Membership no. {item.memberId}</p>}
        </div>
      ))}
    </div>
  )
}

export default MembershipsPreview
