// src/components/Requests/RequestTable.jsx

import React from 'react';
import { Link } from 'react-router';
import { Eye, Footprints, Trash2 } from 'lucide-react';
import { ICON_BUTTON, TABLE, TD } from '../../utils/feesStyles';
import { nameMoment } from '../../utils/moments';
import { getEnquiryType, getFullSource, getPriority, getPurpose, getRequestStatus } from '../../utils/requests';
import { Badge } from '../Common/PageKit';
import { Person } from '../Fees/FeesKit';
import { Head } from '../Money/MoneyKit';

const Text = ({ title, children }) => (
  <>
    <span className="block font-medium text-gray-900">{title}</span>
    <span className="block max-w-72 truncate text-xs text-gray-500" title={children}>{children}</span>
  </>
);

/** `onVisited` and `onDelete` add their buttons. `isOnline` is for a list with online enquiries only. */
const RequestTable = ({ requests, isOnline, onVisited, onDelete }) => (
  <div className="relative overflow-x-auto">
    <table className={TABLE}>
      <Head titles={['Name', isOnline ? 'Asked about' : 'Came for', isOnline ? 'Found us through' : 'How', 'Status', 'Received', 'Actions']} />
      <tbody className="divide-y divide-gray-100 text-gray-700">
        {requests.map(request => (
          <tr key={request._id} className="hover:bg-gray-50">
            <td className={`${TD} pl-5 min-w-52`}>
              <Link to={`/requests/${request._id}`} className="hover:underline"><Person name={request.visitorName} note={request.visitorPhone} /></Link>
            </td>
            <td className={`${TD} min-w-44`}>
              <Text title={request.isOnlineEnquiry ? getEnquiryType(request.enquiryType) : getPurpose(request.purpose)}>{request.message || request.description}</Text>
            </td>
            <td className={TD}>
              {isOnline ? getFullSource(request) : request.isOnlineEnquiry ? `Website, ${getFullSource(request)}` : 'At the college'}
            </td>
            <td className={TD}>
              <span className="flex flex-wrap gap-1">
                <Badge {...getRequestStatus(request.status)} />
                {['high', 'urgent'].includes(request.priority) && <Badge {...getPriority(request.priority)} />}
                {request.convertedToVisit && <Badge label="Visited" color="bg-purple-100 text-purple-800" />}
              </span>
              {request.assignedTo && <span className="mt-1 block text-xs text-gray-500">{request.assignedTo.name}</span>}
            </td>
            <td className={`${TD} whitespace-nowrap`}>{nameMoment(request.createdAt)}</td>
            <td className={`${TD} text-right whitespace-nowrap`}>
              <Link to={`/requests/${request._id}`} aria-label={`Open ${request.visitorName}`} title="Open" className={ICON_BUTTON}><Eye className="w-4 h-4" /></Link>
              {onVisited && !request.convertedToVisit && (
                <button type="button" onClick={() => onVisited(request)} aria-label={`${request.visitorName} came to the college`} title="They came to the college" className={ICON_BUTTON}>
                  <Footprints className="w-4 h-4" />
                </button>
              )}
              {onDelete && (
                <button type="button" onClick={() => onDelete(request)} aria-label={`Delete ${request.visitorName}`} title="Delete" className={ICON_BUTTON}>
                  <Trash2 className="w-4 h-4" />
                </button>
              )}
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  </div>
);

export default RequestTable;
