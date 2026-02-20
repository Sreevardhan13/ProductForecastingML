import React, { useState, useEffect } from 'react';
import { Card, Row, Col, Statistic, Alert, Button, Spin, message, Tag } from 'antd';
import { 
  BarChart, 
  Bar, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  LineChart,
  Line
} from 'recharts';
import { apiService } from '../services/api';

const Analytics = ({ analytics, dataUploaded }) => {
  const [modelMetrics, setModelMetrics] = useState(null);
  const [training, setTraining] = useState(false);
  const [allMetrics, setAllMetrics] = useState(null);

  const handleTrainModels = async () => {
    try {
      setTraining(true);
      const response = await apiService.trainModels();
      // The /train endpoint returns { metrics: {...}, best_model: ..., ... }
      // We need to extract the metrics object
      const metrics = response.data.metrics || response.data;
      setModelMetrics(metrics);
      console.log('Model metrics set:', metrics);
      message.success('Models trained successfully!');
    } catch (error) {
      message.error('Error training models: ' + (error.response?.data?.detail || error.message));
    } finally {
      setTraining(false);
    }
  };

  const loadModelMetrics = async () => {
    try {
      const response = await apiService.getModelMetrics();
      setModelMetrics(response.data);
      try {
        const allResp = await apiService.getAllModelMetrics();
        setAllMetrics(allResp.data);
      } catch (e) {
        // ignore if backend doesn't support
      }
    } catch (error) {
      console.error('Error loading model metrics:', error);
    }
  };

  useEffect(() => {
    if (dataUploaded) {
      loadModelMetrics();
    }
  }, [dataUploaded]);

  useEffect(() => {
    // If data is available but no metrics yet, auto-train
    if (dataUploaded && analytics && (!modelMetrics || Object.keys(modelMetrics).length === 0) && !training) {
      handleTrainModels();
    }
  }, [dataUploaded, analytics, modelMetrics, training]);

  if (!dataUploaded || !analytics) {
    return (
      <div style={{ padding: '40px', textAlign: 'center' }}>
        <Alert
          message="No Data Available"
          description="Please upload the BigBasket dataset to view analytics."
          type="info"
          showIcon
        />
      </div>
    );
  }

  // Prepare data for charts
  const categoryData = Object.entries(analytics.top_categories).slice(0, 10).map(([name, value]) => ({
    name: name.length > 15 ? name.substring(0, 15) + '...' : name,
    value,
    fullName: name
  }));

  const brandData = Object.entries(analytics.top_brands).slice(0, 10).map(([name, value]) => ({
    name: name.length > 15 ? name.substring(0, 15) + '...' : name,
    value,
    fullName: name
  }));

  const pieColors = ['#0088FE', '#00C49F', '#FFBB28', '#FF8042', '#8884D8', '#82CA9D', '#FFC658', '#FF7C7C', '#8DD1E1', '#D084D0'];

  const CustomTooltip = ({ active, payload, label }) => {
    if (active && payload && payload.length) {
      return (
        <div style={{
          background: 'white',
          border: '1px solid #ccc',
          borderRadius: '4px',
          padding: '8px',
          boxShadow: '0 2px 8px rgba(0,0,0,0.1)'
        }}>
          <p style={{ margin: 0, fontWeight: 'bold' }}>{payload[0].payload.fullName}</p>
          <p style={{ margin: 0, color: '#1890ff' }}>
            Products: {payload[0].value}
          </p>
        </div>
      );
    }
    return null;
  };

  return (
    <div style={{ padding: '24px' }}>
      <Row justify="space-between" align="middle" style={{ marginBottom: '24px' }}>
        <Col>
          <h1 style={{ margin: 0, color: '#001529' }}>Analytics Dashboard</h1>
        </Col>
        <Col>
          <Button 
            type="primary" 
            size="large"
            loading={training}
            onClick={handleTrainModels}
          >
            {modelMetrics ? 'Retrain Models' : 'Train ML Models'}
          </Button>
        </Col>
      </Row>

      {/* Model Performance Metrics */}
      {(!modelMetrics || Object.keys(modelMetrics).length === 0) && (
        <Alert
          message="Training models"
          description="No metrics found yet. Training has been started automatically. This may take a few minutes."
          type="info"
          showIcon
          style={{ marginBottom: '16px' }}
        />
      )}
      {modelMetrics && Object.keys(modelMetrics).length > 0 && (
        <>
          <Card 
            title="Model Performance Metrics" 
            style={{ marginBottom: '24px' }}
            extra={
              <div style={{ fontSize: '12px', color: '#666', textAlign: 'right' }}>
                <div><strong>R² Score:</strong> % of variance explained (higher = better)</div>
                <div><strong>MSE:</strong> Average prediction error (lower = better)</div>
              </div>
            }
          >
            <Row gutter={[16, 16]}>
              {Object.entries(modelMetrics).map(([modelName, metrics]) => {
                // Ensure metrics is an object and has the required fields
                if (!metrics || typeof metrics !== 'object') {
                  console.warn(`Invalid metrics for ${modelName}:`, metrics);
                  return null;
                }
                
                const accuracy = metrics.accuracy_percentage !== undefined 
                  ? metrics.accuracy_percentage 
                  : (metrics.r2 !== undefined ? metrics.r2 * 100 : 0);
                
                return (
                <Col xs={24} sm={12} lg={8} key={modelName}>
                  <Card 
                    size="small"
                    title={modelName.replace('_', ' ').toUpperCase()}
                    style={{ textAlign: 'center' }}
                  >
                    <Statistic
                      title="Accuracy"
                      value={accuracy}
                      precision={2}
                      suffix="%"
                      valueStyle={{ 
                        color: accuracy >= 80 ? '#52c41a' : accuracy >= 60 ? '#faad14' : '#ff4d4f',
                        fontSize: '24px',
                        fontWeight: 'bold'
                      }}
                    />
                    {metrics.r2 !== undefined && (
                      <Statistic
                        title="R² Score"
                        value={metrics.r2}
                        precision={3}
                        valueStyle={{ color: '#1890ff', fontSize: '16px' }}
                        style={{ marginTop: '16px' }}
                      />
                    )}
                    {metrics.mse !== undefined && (
                      <Statistic
                        title="MSE"
                        value={metrics.mse}
                        precision={2}
                        valueStyle={{ color: '#666', fontSize: '14px' }}
                        style={{ marginTop: '8px' }}
                      />
                    )}
                    {metrics.best_iteration && (
                      <div style={{ marginTop: '16px' }}>
                        <Tag color="blue">Best Iteration: {metrics.best_iteration}</Tag>
                      </div>
                    )}
                  </Card>
                </Col>
                );
              }).filter(Boolean)}
            </Row>
            
            {/* Explanation Card */}
            <Card 
              type="inner" 
              title="Understanding the Metrics" 
              style={{ marginTop: '16px', background: '#f0f2f5' }}
            >
              <Row gutter={[16, 16]}>
                <Col xs={24} md={12}>
                  <h4 style={{ color: '#1890ff', marginBottom: '8px' }}>R² Score (Accuracy %)</h4>
                  <p style={{ margin: 0, fontSize: '14px', lineHeight: '1.6' }}>
                    <strong>What it means:</strong> How much of the demand variance your model explains.<br/>
                    <strong>Range:</strong> 0% to 100% (higher is better)<br/>
                    <strong>Interpretation:</strong> If R² = 99%, your model explains 99% of why demand varies. This means predictions are very reliable and accurate.
                  </p>
                </Col>
                <Col xs={24} md={12}>
                  <h4 style={{ color: '#faad14', marginBottom: '8px' }}>MSE (Mean Squared Error)</h4>
                  <p style={{ margin: 0, fontSize: '14px', lineHeight: '1.6' }}>
                    <strong>What it means:</strong> Average squared difference between predicted and actual demand.<br/>
                    <strong>Range:</strong> 0 to ∞ (lower is better, NOT a percentage)<br/>
                    <strong>Interpretation:</strong> Lower MSE means predictions are closer to actual values. This measures prediction error - smaller numbers mean better accuracy.
                  </p>
                </Col>
              </Row>
            </Card>
          </Card>

          {allMetrics && allMetrics.datasets && (
            <Card title="Metrics by Dataset" style={{ marginBottom: '24px' }}>
              <Row gutter={[16, 16]}>
                {Object.entries(allMetrics.datasets).map(([datasetName, metrics]) => (
                  <Col xs={24} md={12} key={datasetName}>
                    <Card size="small" title={datasetName.toUpperCase()}>
                      {metrics && metrics.status === 'not_trained' ? (
                        <Alert
                          message="Not trained"
                          description={`Train models after switching to ${datasetName} to see MSE and R² here.`}
                          type="warning"
                          showIcon
                        />
                      ) : (
                        <Row gutter={[12, 12]}>
                          {Object.entries(metrics).map(([modelName, m]) => (
                            <Col span={12} key={modelName}>
                              <Card size="small" title={modelName.replace('_',' ').toUpperCase()}>
                                {m.r2 !== undefined && (
                                  <Statistic title="R²" value={m.r2} precision={3} />
                                )}
                                {m.mse !== undefined && (
                                  <Statistic title="MSE" value={m.mse} precision={2} />
                                )}
                              </Card>
                            </Col>
                          ))}
                        </Row>
                      )}
                    </Card>
                  </Col>
                ))}
              </Row>
            </Card>
          )}

          {/* XGBoost Feature Importance */}
          {modelMetrics.xgboost && modelMetrics.xgboost.feature_importance && (
            <Card title="XGBoost Feature Importance" style={{ marginBottom: '24px' }}>
              <Row gutter={[16, 16]}>
                <Col xs={24} lg={16}>
                  <ResponsiveContainer width="100%" height={300}>
                    <BarChart
                      data={Object.entries(modelMetrics.xgboost.feature_importance)
                        .sort((a, b) => b[1] - a[1])
                        .map(([name, value]) => ({
                          name: name.replace('_', ' ').replace(/\b\w/g, l => l.toUpperCase()),
                          value: value.toFixed(4),
                          fullValue: value
                        }))}
                      layout="vertical"
                    >
                      <CartesianGrid strokeDasharray="3 3" />
                      <XAxis type="number" />
                      <YAxis dataKey="name" type="category" width={150} />
                      <Tooltip formatter={(value) => `Importance: ${parseFloat(value).toFixed(4)}`} />
                      <Bar dataKey="value" fill="#52c41a" />
                    </BarChart>
                  </ResponsiveContainer>
                </Col>
                <Col xs={24} lg={8}>
                  <Card title="Top Features" size="small">
                    {Object.entries(modelMetrics.xgboost.feature_importance)
                      .sort((a, b) => b[1] - a[1])
                      .slice(0, 5)
                      .map(([name, value], index) => (
                        <div key={name} style={{ marginBottom: '12px' }}>
                          <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '4px' }}>
                            <span style={{ fontWeight: 'bold' }}>
                              #{index + 1} {name.replace('_', ' ')}
                            </span>
                            <Tag color={index === 0 ? 'red' : index === 1 ? 'orange' : 'blue'}>
                              {(value * 100).toFixed(2)}%
                            </Tag>
                          </div>
                          <div style={{ 
                            width: '100%', 
                            height: '8px', 
                            background: '#f0f0f0', 
                            borderRadius: '4px',
                            overflow: 'hidden'
                          }}>
                            <div style={{
                              width: `${(value / Math.max(...Object.values(modelMetrics.xgboost.feature_importance))) * 100}%`,
                              height: '100%',
                              background: index === 0 ? '#ff4d4f' : index === 1 ? '#faad14' : '#1890ff',
                              transition: 'width 0.3s'
                            }} />
                          </div>
                        </div>
                      ))}
                  </Card>
                </Col>
              </Row>
            </Card>
          )}
        </>
      )}

      {/* Price Distribution */}
      <Row gutter={[16, 16]} style={{ marginBottom: '24px' }}>
        <Col xs={24} lg={12}>
          <Card title="Price Distribution">
            <ResponsiveContainer width="100%" height={300}>
              <BarChart data={[
                { range: '0-100', count: 0 },
                { range: '100-500', count: 0 },
                { range: '500-1000', count: 0 },
                { range: '1000+', count: 0 }
              ]}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="range" />
                <YAxis />
                <Tooltip />
                <Bar dataKey="count" fill="#1890ff" />
              </BarChart>
            </ResponsiveContainer>
          </Card>
        </Col>
        
        <Col xs={24} lg={12}>
          <Card title="Rating Distribution">
            <ResponsiveContainer width="100%" height={300}>
              <BarChart data={[
                { rating: '1-2', count: 0 },
                { rating: '2-3', count: 0 },
                { rating: '3-4', count: 0 },
                { rating: '4-5', count: 0 }
              ]}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="rating" />
                <YAxis />
                <Tooltip />
                <Bar dataKey="count" fill="#52c41a" />
              </BarChart>
            </ResponsiveContainer>
          </Card>
        </Col>
      </Row>

      {/* Category Analysis */}
      <Row gutter={[16, 16]} style={{ marginBottom: '24px' }}>
        <Col xs={24} lg={12}>
          <Card title="Top Categories">
            <ResponsiveContainer width="100%" height={400}>
              <BarChart data={categoryData} layout="horizontal">
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis type="number" />
                <YAxis dataKey="name" type="category" width={100} />
                <Tooltip content={<CustomTooltip />} />
                <Bar dataKey="value" fill="#1890ff" />
              </BarChart>
            </ResponsiveContainer>
          </Card>
        </Col>
        
        <Col xs={24} lg={12}>
          <Card title="Category Distribution">
            <ResponsiveContainer width="100%" height={400}>
              <PieChart>
                <Pie
                  data={categoryData.slice(0, 6)}
                  cx="50%"
                  cy="50%"
                  labelLine={false}
                  label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}
                  outerRadius={80}
                  fill="#8884d8"
                  dataKey="value"
                >
                  {categoryData.slice(0, 6).map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={pieColors[index % pieColors.length]} />
                  ))}
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
          </Card>
        </Col>
      </Row>

      {/* Brand Analysis */}
      <Row gutter={[16, 16]}>
        <Col xs={24} lg={12}>
          <Card title="Top Brands">
            <ResponsiveContainer width="100%" height={400}>
              <BarChart data={brandData} layout="horizontal">
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis type="number" />
                <YAxis dataKey="name" type="category" width={100} />
                <Tooltip content={<CustomTooltip />} />
                <Bar dataKey="value" fill="#52c41a" />
              </BarChart>
            </ResponsiveContainer>
          </Card>
        </Col>
        
        <Col xs={24} lg={12}>
          <Card title="Brand Distribution">
            <ResponsiveContainer width="100%" height={400}>
              <PieChart>
                <Pie
                  data={brandData.slice(0, 6)}
                  cx="50%"
                  cy="50%"
                  labelLine={false}
                  label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}
                  outerRadius={80}
                  fill="#8884d8"
                  dataKey="value"
                >
                  {brandData.slice(0, 6).map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={pieColors[index % pieColors.length]} />
                  ))}
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
          </Card>
        </Col>
      </Row>

      {/* Key Insights */}
      <Card title="Key Insights" style={{ marginTop: '24px' }}>
        <Row gutter={[16, 16]}>
          <Col xs={24} sm={12} lg={6}>
            <Statistic
              title="Most Popular Category"
              value={Object.keys(analytics.top_categories)[0]}
              valueStyle={{ fontSize: '16px' }}
            />
          </Col>
          <Col xs={24} sm={12} lg={6}>
            <Statistic
              title="Top Brand"
              value={Object.keys(analytics.top_brands)[0]}
              valueStyle={{ fontSize: '16px' }}
            />
          </Col>
          <Col xs={24} sm={12} lg={6}>
            <Statistic
              title="Average Price"
              value={analytics.price_stats.avg_sale_price}
              prefix="₹"
              precision={0}
              valueStyle={{ color: '#52c41a' }}
            />
          </Col>
          <Col xs={24} sm={12} lg={6}>
            <Statistic
              title="Average Rating"
              value={analytics.rating_stats.avg_rating}
              precision={1}
              valueStyle={{ color: '#faad14' }}
            />
          </Col>
        </Row>
      </Card>
    </div>
  );
};

export default Analytics;

