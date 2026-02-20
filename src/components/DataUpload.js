import React, { useState } from 'react';
import { Card, Upload, Button, message, Progress, Alert, Typography } from 'antd';
import { InboxOutlined, CloudUploadOutlined } from '@ant-design/icons';

const { Dragger } = Upload;
const { Title, Text } = Typography;

const DataUpload = ({ onUpload, loading }) => {
  const [fileList, setFileList] = useState([]);
  const [uploading, setUploading] = useState(false);

  const handleUpload = async (options) => {
    const { file, onSuccess, onError } = options;
    
    console.log('DataUpload: handleUpload called with file:', file);
    
    // Validate file type
    if (!file.name.toLowerCase().endsWith('.csv')) {
      message.error('Please upload a CSV file');
      onError(new Error('Invalid file type'));
      return;
    }

    // Validate file size (max 50MB)
    if (file.size > 50 * 1024 * 1024) {
      message.error('File size must be less than 50MB');
      onError(new Error('File too large'));
      return;
    }

    try {
      setUploading(true);
      console.log('DataUpload: Calling onUpload function...');
      await onUpload(file);
      console.log('DataUpload: Upload completed successfully');
      onSuccess();
      setFileList([]);
    } catch (error) {
      console.error('DataUpload: Upload failed:', error);
      onError(error);
    } finally {
      setUploading(false);
    }
  };

  const uploadProps = {
    name: 'file',
    multiple: false,
    accept: '.csv',
    fileList,
    beforeUpload: () => false, // Prevent auto upload
    onChange: (info) => {
      setFileList(info.fileList.slice(-1)); // Keep only the latest file
    },
    customRequest: handleUpload,
  };

  return (
    <div style={{ padding: '24px' }}>
      <Title level={2} style={{ marginBottom: '24px', color: '#001529' }}>
        Data Upload
      </Title>
      
      <Alert
        message="Supported Dataset Formats"
        description={
          <div>
            <p>We support multiple ecommerce dataset formats:</p>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px', marginTop: '12px' }}>
              <div>
                <h4>📊 BigBasket Format</h4>
                <ul style={{ fontSize: '12px', margin: '8px 0' }}>
                  <li>product, category, sub_category</li>
                  <li>brand, sale_price, market_price</li>
                  <li>type, rating, description</li>
                </ul>
              </div>
              <div>
                <h4>🛒 Flipkart Format</h4>
                <ul style={{ fontSize: '12px', margin: '8px 0' }}>
                  <li>product_name, product_category_tree</li>
                  <li>retail_price, discounted_price</li>
                  <li>brand, product_rating, description</li>
                </ul>
              </div>
            </div>
            <p style={{ marginTop: '12px' }}><strong>File size limit:</strong> 50MB maximum</p>
            <p><strong>Auto-detection:</strong> We automatically detect and standardize your dataset format</p>
          </div>
        }
        type="info"
        showIcon
        style={{ marginBottom: '24px' }}
      />

      <Card style={{ marginBottom: '24px' }}>
        <Dragger {...uploadProps} style={{ padding: '40px' }}>
          <p className="ant-upload-drag-icon">
            <InboxOutlined style={{ fontSize: '48px', color: '#1890ff' }} />
          </p>
          <p className="ant-upload-text" style={{ fontSize: '16px', marginBottom: '8px' }}>
            Click or drag CSV file to this area to upload
          </p>
          <p className="ant-upload-hint" style={{ color: '#666' }}>
            Support for single CSV file upload. File will be processed for demand forecasting analysis.
          </p>
        </Dragger>
      </Card>

      {uploading && (
        <Card>
          <div style={{ textAlign: 'center' }}>
            <Progress 
              type="circle" 
              percent={75} 
              status="active"
              style={{ marginBottom: '16px' }}
            />
            <Title level={4}>Processing Dataset...</Title>
            <Text type="secondary">
              Please wait while we process your data and prepare it for analysis.
            </Text>
          </div>
        </Card>
      )}

      <Card title="Sample Data Formats" style={{ marginTop: '24px' }}>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' }}>
          <div>
            <h4>📊 BigBasket Format</h4>
            <div style={{ 
              background: '#f5f5f5', 
              padding: '12px', 
              borderRadius: '4px',
              fontFamily: 'monospace',
              fontSize: '10px',
              overflow: 'auto',
              maxHeight: '200px'
            }}>
              <pre>{`product,category,sub_category,brand,sale_price,market_price,type,rating
Garlic Oil - Vegetarian Capsule,Beauty & Hygiene,Hair Care,Sri Sri Ayurveda,220,220,Hair Oil & Serum,4.1
Water Bottle - Orange,Kitchen Garden & Pets,Storage & Accessories,Mastercook,180,180,Water & Fridge Bottles,2.3`}</pre>
            </div>
          </div>
          <div>
            <h4>🛒 Flipkart Format</h4>
            <div style={{ 
              background: '#f5f5f5', 
              padding: '12px', 
              borderRadius: '4px',
              fontFamily: 'monospace',
              fontSize: '10px',
              overflow: 'auto',
              maxHeight: '200px'
            }}>
              <pre>{`product_name,product_category_tree,retail_price,discounted_price,brand,product_rating
Alisha Solid Women's Cycling Shorts,"[""Clothing >> Women's Clothing""]",999,379,Alisha,4.1
FabHomeDecor Fabric Double Sofa Bed,"[""Furniture >> Living Room""]",32157,22646,FabHomeDecor,4.2`}</pre>
            </div>
          </div>
        </div>
      </Card>

      <Card title="What Happens After Upload?" style={{ marginTop: '24px' }}>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(250px, 1fr))', gap: '16px' }}>
          <div style={{ textAlign: 'center', padding: '16px' }}>
            <CloudUploadOutlined style={{ fontSize: '32px', color: '#1890ff', marginBottom: '8px' }} />
            <Title level={5}>Data Validation</Title>
            <Text type="secondary">We validate your data structure and clean any inconsistencies</Text>
          </div>
          <div style={{ textAlign: 'center', padding: '16px' }}>
            <CloudUploadOutlined style={{ fontSize: '32px', color: '#52c41a', marginBottom: '8px' }} />
            <Title level={5}>Feature Engineering</Title>
            <Text type="secondary">Create demand proxy and encode categorical variables</Text>
          </div>
          <div style={{ textAlign: 'center', padding: '16px' }}>
            <CloudUploadOutlined style={{ fontSize: '32px', color: '#faad14', marginBottom: '8px' }} />
            <Title level={5}>Analytics Ready</Title>
            <Text type="secondary">Your data is now ready for forecasting and analysis</Text>
          </div>
        </div>
      </Card>
    </div>
  );
};

export default DataUpload;
