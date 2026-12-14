/* eslint-disable react/prop-types */
import { filledReferees, refereesOnRequest } from '@/lib/resume'

function RefereesPreview({ resumeInfo }) {
  const onRequest = refereesOnRequest(resumeInfo?.referees)
  const items = filledReferees(resumeInfo?.referees)
  if (!onRequest && !items.length) return null

  return (
    <div className='my-6'>
      <h2 className='cv-section-title text-center font-bold text-sm mb-2' style={{ color: resumeInfo?.themeColor }}>
        Referees
      </h2>
      <hr style={{ borderColor: resumeInfo?.themeColor }} />
      {onRequest ? (
        <p className='cv-entry text-xs my-3 text-center italic'>Available on request.</p>
      ) : (
        <div className='grid grid-cols-2 gap-x-6'>
          {items.map((item, index) => (
            <div key={index} className='cv-entry my-3 text-xs'>
              <h2 className='text-sm font-bold' style={{ color: resumeInfo?.themeColor }}>{item.name}</h2>
              {(item.position || item.organization) && <p>{[item.position, item.organization].filter(Boolean).join(', ')}</p>}
              {item.phone && <p>{item.phone}</p>}
              {item.email && <p className='break-all'>{item.email}</p>}
            </div>
          ))}
        </div>
      )}
    </div>
  )
}

export default RefereesPreview
