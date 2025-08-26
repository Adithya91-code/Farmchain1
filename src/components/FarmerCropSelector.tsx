import React, { useState } from 'react';
import { X, User, Wheat, Calendar, ShoppingCart } from 'lucide-react';
import { Crop } from '../types';
import { useAuth } from '../hooks/useAuth';
import { storage } from '../lib/storage';

interface FarmerCropSelectorProps {
  onClose: () => void;
  onSave: () => void;
}

const FarmerCropSelector: React.FC<FarmerCropSelectorProps> = ({ onClose, onSave }) => {
  const [farmerId, setFarmerId] = useState('');
  const [farmerCrops, setFarmerCrops] = useState<Crop[]>([]);
  const [selectedCrops, setSelectedCrops] = useState<string[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [farmerInfo, setFarmerInfo] = useState<any>(null);

  const { user } = useAuth();

  const handleFarmerIdSearch = () => {
    if (!farmerId || farmerId.length !== 3) {
      setError('Please enter a valid 3-digit farmer ID');
      return;
    }

    const farmer = storage.getFarmerByFarmerId(farmerId);
    if (!farmer) {
      setError('Farmer not found with this ID');
      setFarmerCrops([]);
      setFarmerInfo(null);
      return;
    }

    const crops = storage.getCropsByFarmerId(farmerId);
    setFarmerCrops(crops);
    setFarmerInfo(farmer);
    setError('');
    setSelectedCrops([]);
  };

  const handleCropSelection = (cropId: string) => {
    setSelectedCrops(prev => 
      prev.includes(cropId) 
        ? prev.filter(id => id !== cropId)
        : [...prev, cropId]
    );
  };

  const handleAddSelectedCrops = async () => {
    if (selectedCrops.length === 0) {
      setError('Please select at least one crop');
      return;
    }

    setLoading(true);
    setError('');

    try {
      selectedCrops.forEach(cropId => {
        const originalCrop = farmerCrops.find(c => c.id === cropId);
        if (originalCrop && user) {
          // Update the original crop with distributor info
          const updatedCrop = {
            ...originalCrop,
            farmer_info: {
              farmer_id: farmerInfo.farmer_id,
              name: farmerInfo.name || farmerInfo.email,
              location: farmerInfo.location || 'Location not specified'
            },
            distributor_info: {
              distributor_id: user.distributor_id!,
              name: user.name || user.email,
              location: user.location || 'Location not specified',
              received_date: new Date().toISOString().split('T')[0],
              sent_to_retailer: '',
              retailer_location: ''
            }
          };

          storage.updateCrop(cropId, updatedCrop);

          // Add supply chain entry
          storage.addSupplyChainEntry({
            id: Math.random().toString(36).substr(2, 9),
            crop_id: cropId,
            user_id: user.id,
            user_role: user.role,
            entry_date: new Date().toISOString(),
            details: {
              farmer_id: farmerId,
              distributor_id: user.distributor_id,
              action: 'received_from_farmer'
            }
          });
        }
      });

      onSave();
      onClose();
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
      <div className="bg-white rounded-xl shadow-2xl w-full max-w-4xl max-h-[90vh] overflow-y-auto">
        <div className="flex justify-between items-center p-6 border-b border-gray-200">
          <h2 className="text-2xl font-bold text-gray-800 flex items-center space-x-2">
            <ShoppingCart className="h-6 w-6 text-purple-600" />
            <span>Add Crops from Farmer</span>
          </h2>
          <button
            onClick={onClose}
            className="p-2 text-gray-400 hover:text-gray-600 rounded-lg hover:bg-gray-100 transition-colors"
          >
            <X className="h-6 w-6" />
          </button>
        </div>

        {error && (
          <div className="mx-6 mt-4 p-3 bg-red-100 border border-red-300 text-red-700 rounded-lg text-sm">
            {error}
          </div>
        )}

        <div className="p-6 space-y-6">
          {/* Farmer ID Search */}
          <div className="bg-orange-50 p-4 rounded-lg">
            <label className="block text-sm font-medium text-gray-700 mb-2">
              <User className="inline h-4 w-4 mr-1" />
              Enter Farmer ID (3-digit)
            </label>
            <div className="flex space-x-3">
              <input
                type="text"
                value={farmerId}
                onChange={(e) => setFarmerId(e.target.value)}
                className="flex-1 px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent"
                placeholder="Enter 3-digit farmer ID"
                maxLength={3}
                pattern="[0-9]{3}"
              />
              <button
                onClick={handleFarmerIdSearch}
                className="px-4 py-2 bg-purple-600 hover:bg-purple-700 text-white rounded-lg transition-colors"
              >
                Search
              </button>
            </div>
          </div>

          {/* Farmer Info */}
          {farmerInfo && (
            <div className="bg-green-50 p-4 rounded-lg">
              <h3 className="font-semibold text-gray-800 mb-2">Farmer Information</h3>
              <p><strong>Name:</strong> {farmerInfo.name || farmerInfo.email}</p>
              <p><strong>Location:</strong> {farmerInfo.location || 'Not specified'}</p>
              <p><strong>Farmer ID:</strong> {farmerInfo.farmer_id}</p>
            </div>
          )}

          {/* Available Crops */}
          {farmerCrops.length > 0 && (
            <div>
              <h3 className="text-lg font-semibold text-gray-800 mb-4">Available Crops ({farmerCrops.length})</h3>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {farmerCrops.map((crop) => (
                  <div
                    key={crop.id}
                    className={`border rounded-lg p-4 cursor-pointer transition-all ${
                      selectedCrops.includes(crop.id)
                        ? 'border-purple-500 bg-purple-50 ring-2 ring-purple-500 ring-opacity-20'
                        : 'border-gray-300 hover:border-purple-300'
                    }`}
                    onClick={() => handleCropSelection(crop.id)}
                  >
                    <div className="flex items-center space-x-2 mb-2">
                      <input
                        type="checkbox"
                        checked={selectedCrops.includes(crop.id)}
                        onChange={() => handleCropSelection(crop.id)}
                        className="text-purple-600 focus:ring-purple-500"
                      />
                      <Wheat className="h-4 w-4 text-orange-600" />
                      <h4 className="font-semibold text-gray-800">{crop.name}</h4>
                    </div>
                    
                    {crop.image_url && (
                      <img
                        src={crop.image_url}
                        alt={crop.name}
                        className="w-full h-24 object-cover rounded mb-2"
                      />
                    )}
                    
                    <div className="text-sm text-gray-600 space-y-1">
                      <p><strong>Type:</strong> {crop.crop_type}</p>
                      <div className="flex items-center space-x-1">
                        <Calendar className="h-3 w-3" />
                        <span>Harvest: {new Date(crop.harvest_date).toLocaleDateString()}</span>
                      </div>
                      <div className="flex items-center space-x-1">
                        <Calendar className="h-3 w-3" />
                        <span>Expires: {new Date(crop.expiry_date).toLocaleDateString()}</span>
                      </div>
                      <p><strong>Soil:</strong> {crop.soil_type}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {farmerCrops.length === 0 && farmerId && !error && (
            <div className="text-center py-8">
              <Wheat className="h-16 w-16 text-gray-300 mx-auto mb-4" />
              <p className="text-gray-600">No crops found for this farmer</p>
            </div>
          )}

          {/* Action Buttons */}
          {selectedCrops.length > 0 && (
            <div className="flex justify-between items-center pt-6 border-t border-gray-200">
              <p className="text-sm text-gray-600">
                {selectedCrops.length} crop{selectedCrops.length > 1 ? 's' : ''} selected
              </p>
              <div className="flex space-x-3">
                <button
                  onClick={onClose}
                  className="px-6 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition-colors"
                >
                  Cancel
                </button>
                <button
                  onClick={handleAddSelectedCrops}
                  disabled={loading}
                  className="px-6 py-2 bg-purple-600 hover:bg-purple-700 disabled:bg-purple-400 text-white rounded-lg transition-colors"
                >
                  {loading ? 'Adding...' : `Add Selected Crops (${selectedCrops.length})`}
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default FarmerCropSelector;