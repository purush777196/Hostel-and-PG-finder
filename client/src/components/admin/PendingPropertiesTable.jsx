import React from 'react';
import { PropertyModerationCard } from './PropertyModerationCard';

export const PendingPropertiesTable = ({
  properties = [],
  onViewDetails,
  onApprove,
  onReject,
  isModerating,
}) => {
  return (
    <div className="space-y-3">
      {properties.map((property) => (
        <PropertyModerationCard
          key={property._id || property.id}
          property={property}
          onViewDetails={onViewDetails}
          onApprove={onApprove}
          onReject={onReject}
          isModerating={isModerating}
        />
      ))}
    </div>
  );
};

export default PendingPropertiesTable;
