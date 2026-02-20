import React, { useState, useEffect } from 'react';
import { 
  Card, 
  Form, 
  Select, 
  InputNumber, 
  Button, 
  Table, 
  Alert, 
  Row, 
  Col, 
  Spin,
  message,
  Tag,
  Statistic,
  Progress
} from 'antd';
import { 
  LineChart, 
  Line, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  ResponsiveContainer,
  BarChart,
  Bar
} from 'recharts';
import { apiService } from '../services/api';

const { Option } = Select;

const Forecasting = ({ categories, dataUploaded }) => {
  const [form] = Form.useForm();
  const [loading, setLoading] = useState(false);
  const [predictions, setPredictions] = useState(null);
  const [modelMetrics, setModelMetrics] = useState(null);
  const [modelsTrained, setModelsTrained] = useState(false);

  const columns = [
    {
      title: 'Product',
      dataIndex: 'product',
      key: 'product',
      ellipsis: true,
      width: 200,
    },
    {
      title: 'Category',
      dataIndex: 'category',
      key: 'category',
      width: 120,
      render: (category) => <Tag color="blue">{category}</Tag>,
    },
    {
      title: 'Brand',
      dataIndex: 'brand',
      key: 'brand',
      width: 120,
    },
    {
      title: 'Price (₹)',
      dataIndex: 'sale_price',
      key: 'sale_price',
      width: 100,
      render: (price) => `₹${price.toLocaleString('en-IN')}`,
    },
    {
      title: 'Rating',
      dataIndex: 'rating',
      key: 'rating',
      width: 80,
      render: (rating) => (
        <Tag color={rating >= 4 ? 'green' : rating >= 3 ? 'orange' : 'red'}>
          {rating}/5
        </Tag>
      ),
    },
    {
      title: 'Discount %',
      dataIndex: 'discount_percentage',
      key: 'discount_percentage',
      width: 100,
      render: (discount) => (
        <Tag color={discount > 20 ? 'green' : discount > 10 ? 'orange' : 'default'}>
          {discount.toFixed(1)}%
        </Tag>
      ),
    },
    {
      title: 'Predicted Demand',
      dataIndex: 'predicted_demand',
      key: 'predicted_demand',
      width: 120,
      render: (demand) => (
        <Statistic
          value={demand}
          precision={2}
          valueStyle={{ 
            fontSize: '14px',
            color: demand > 5 ? '#52c41a' : demand > 3 ? '#faad14' : '#ff4d4f'
          }}
        />
      ),
      sorter: (a, b) => a.predicted_demand - b.predicted_demand,
    },
  ];

  const loadModelMetrics = async () => {
    try {
      const response = await apiService.getModelMetrics();
      setModelMetrics(response.data);
      setModelsTrained(Object.keys(response.data).length > 0);
    } catch (error) {
      console.error('Error loading model metrics:', error);
    }
  };

  useEffect(() => {
    if (dataUploaded) {
      loadModelMetrics();
    }
  }, [dataUploaded]);

  const handleForecast = async (values) => {
    try {
      setLoading(true);
      const response = await apiService.generateForecast(values);
      setPredictions(response.data);
      message.success('Forecast generated successfully!');
    } catch (error) {
      message.error('Error generating forecast: ' + (error.response?.data?.detail || error.message));
    } finally {
      setLoading(false);
    }
  };

  const getChartData = () => {
    if (!predictions || !predictions.predictions) return [];
    
    return predictions.predictions.slice(0, 10).map((item, index) => ({
      name: item.product.length > 20 ? item.product.substring(0, 20) + '...' : item.product,
      demand: item.predicted_demand,
      price: item.sale_price,
      rating: item.rating,
    }));
  };

  const getTopPerformers = () => {
    if (!predictions || !predictions.predictions) return [];
    
    return predictions.predictions.slice(0, 5);
  };

  if (!dataUploaded) {
    return (
      <div style={{ padding: '40px', textAlign: 'center' }}>
        <Alert
          message="No Data Available"
          description="Please upload the BigBasket dataset to start forecasting."
          type="info"
          showIcon
        />
      </div>
    );
  }

  return (
    <div style={{ padding: '24px' }}>
      <h1 style={{ marginBottom: '24px', color: '#001529' }}>Demand Forecasting</h1>

      {/* Model Status */}
      <Card style={{ marginBottom: '24px' }}>
        <Row justify="space-between" align="middle">
          <Col>
            <h3 style={{ margin: 0 }}>Model Status</h3>
            <p style={{ margin: 0, color: '#666' }}>
              {modelsTrained ? 'Models are trained and ready for forecasting' : 'Train models first to start forecasting'}
            </p>
          </Col>
          <Col>
            {modelsTrained ? (
              <Tag color="green">Ready</Tag>
            ) : (
              <Tag color="orange">Not Trained</Tag>
            )}
          </Col>
        </Row>
      </Card>

      {/* Forecasting Form */}
      <Card title="Forecasting Parameters" style={{ marginBottom: '24px' }}>
        <Form
          form={form}
          layout="vertical"
          onFinish={handleForecast}
          disabled={!modelsTrained}
        >
          <Row gutter={[16, 16]}>
            <Col xs={24} sm={12} lg={8}>
              <Form.Item
                name="category"
                label="Product Category"
              >
                <Select
                  placeholder="Select category (optional)"
                  allowClear
                >
                  {categories.categories?.map(category => (
                    <Option key={category} value={category}>
                      {category}
                    </Option>
                  ))}
                </Select>
              </Form.Item>
            </Col>
            
            <Col xs={24} sm={12} lg={8}>
              <Form.Item
                name="model_type"
                label="ML Model"
                initialValue="best"
              >
                <Select>
                  <Option value="best">Best Model (Auto-select)</Option>
                  <Option value="random_forest">Random Forest</Option>
                  <Option value="xgboost">XGBoost</Option>
                  <Option value="neural_network">Neural Network</Option>
                </Select>
              </Form.Item>
            </Col>
            
            <Col xs={24} sm={12} lg={8}>
              <Form.Item
                name="rating_threshold"
                label="Minimum Rating"
                initialValue={3.0}
              >
                <InputNumber
                  min={1}
                  max={5}
                  step={0.1}
                  style={{ width: '100%' }}
                />
              </Form.Item>
            </Col>
          </Row>

          <Row gutter={[16, 16]}>
            <Col xs={24} sm={12} lg={6}>
              <Form.Item
                name={['price_range', 'min']}
                label="Min Price (₹)"
                initialValue={0}
              >
                <InputNumber
                  min={0}
                  style={{ width: '100%' }}
                />
              </Form.Item>
            </Col>
            
            <Col xs={24} sm={12} lg={6}>
              <Form.Item
                name={['price_range', 'max']}
                label="Max Price (₹)"
                initialValue={10000}
              >
                <InputNumber
                  min={0}
                  style={{ width: '100%' }}
                />
              </Form.Item>
            </Col>
            
            <Col xs={24} sm={12} lg={12}>
              <Form.Item label=" " style={{ marginTop: '30px' }}>
                <Button 
                  type="primary" 
                  htmlType="submit" 
                  loading={loading}
                  disabled={!modelsTrained}
                  size="large"
                >
                  Generate Forecast
                </Button>
              </Form.Item>
            </Col>
          </Row>
        </Form>
      </Card>

      {/* Results */}
      {loading && (
        <Card>
          <div style={{ textAlign: 'center', padding: '40px' }}>
            <Progress type="circle" percent={75} status="active" />
            <h3 style={{ marginTop: '16px' }}>Generating Forecasts...</h3>
            <p style={{ color: '#666' }}>Analyzing data and predicting demand patterns</p>
          </div>
        </Card>
      )}

      {predictions && !loading && (
        <>
          {/* Summary Statistics */}
          <Row gutter={[16, 16]} style={{ marginBottom: '24px' }}>
            <Col xs={24} sm={8}>
              <Card>
                <Statistic
                  title="Products Analyzed"
                  value={predictions.total_products_analyzed}
                  prefix="📊"
                  valueStyle={{ color: '#1890ff' }}
                />
              </Card>
            </Col>
            <Col xs={24} sm={8}>
              <Card>
                <Statistic
                  title="Model Used"
                  value={predictions.model_used.replace('_', ' ').toUpperCase()}
                  valueStyle={{ color: '#52c41a', fontSize: '16px' }}
                />
              </Card>
            </Col>
            <Col xs={24} sm={8}>
              <Card>
                <Statistic
                  title="Top Demand Score"
                  value={predictions.predictions[0]?.predicted_demand || 0}
                  precision={2}
                  valueStyle={{ color: '#faad14' }}
                />
              </Card>
            </Col>
          </Row>

          {/* Top Performers Chart */}
          <Row gutter={[16, 16]} style={{ marginBottom: '24px' }}>
            <Col xs={24} lg={12}>
              <Card title="Top 10 Products by Demand">
                <ResponsiveContainer width="100%" height={300}>
                  <BarChart data={getChartData()}>
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis dataKey="name" angle={-45} textAnchor="end" height={100} />
                    <YAxis />
                    <Tooltip />
                    <Bar dataKey="demand" fill="#1890ff" />
                  </BarChart>
                </ResponsiveContainer>
              </Card>
            </Col>
            
            <Col xs={24} lg={12}>
              <Card title="Demand vs Price Analysis">
                <ResponsiveContainer width="100%" height={300}>
                  <LineChart data={getChartData()}>
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis dataKey="name" angle={-45} textAnchor="end" height={100} />
                    <YAxis />
                    <Tooltip />
                    <Line type="monotone" dataKey="demand" stroke="#52c41a" strokeWidth={2} />
                    <Line type="monotone" dataKey="price" stroke="#ff4d4f" strokeWidth={2} />
                  </LineChart>
                </ResponsiveContainer>
              </Card>
            </Col>
          </Row>

          {/* Top Performers */}
          <Card title="Top 5 High-Demand Products" style={{ marginBottom: '24px' }}>
            <Row gutter={[16, 16]}>
              {getTopPerformers().map((product, index) => (
                <Col xs={24} sm={12} lg={8} key={index}>
                  <Card size="small" style={{ textAlign: 'center' }}>
                    <h4 style={{ margin: '0 0 8px 0' }}>
                      #{index + 1} {product.product.length > 30 ? product.product.substring(0, 30) + '...' : product.product}
                    </h4>
                    <Tag color="blue">{product.category}</Tag>
                    <br />
                    <Statistic
                      value={product.predicted_demand}
                      precision={2}
                      valueStyle={{ fontSize: '18px', color: '#52c41a' }}
                    />
                    <p style={{ margin: '4px 0 0 0', color: '#666' }}>
                      ₹{product.sale_price} • {product.rating}/5 ⭐
                    </p>
                  </Card>
                </Col>
              ))}
            </Row>
          </Card>

          {/* Detailed Results Table */}
          <Card title="Detailed Forecast Results">
            <Table
              columns={columns}
              dataSource={predictions.predictions}
              rowKey={(record, index) => index}
              pagination={{
                pageSize: 20,
                showSizeChanger: true,
                showQuickJumper: true,
                showTotal: (total, range) => `${range[0]}-${range[1]} of ${total} products`,
              }}
              scroll={{ x: 800 }}
            />
          </Card>
        </>
      )}
    </div>
  );
};

export default Forecasting;

